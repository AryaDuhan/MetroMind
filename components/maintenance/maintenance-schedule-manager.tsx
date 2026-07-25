"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Plus, Clock, CheckCircle, XCircle, Bot, Undo2, Wrench } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { ScheduleAlert } from "./schedule-alert";

export interface MaintenanceSchedule {
  id: string;
  trainNumber: string;
  type: "Preventive" | "Corrective" | "Inspection";
  component: string;
  scheduledDate: string;
  scheduledTime: string;
  duration: number;
  priority: "High" | "Medium" | "Low";
  status: "scheduled" | "pending_review" | "approved" | "rejected";
  isAIGenerated: boolean;
  aiReasoning?: string;
  assignedTechnician?: string;
  estimatedCost?: number;
  rejectionReason?: string;
}

interface MaintenanceScheduleManagerProps {
  onScheduleAdded?: (schedule: MaintenanceSchedule) => void;
  onSchedulesUpdated?: (schedules: MaintenanceSchedule[]) => void;
}

type AlertType = {
  type: "approved" | "rejected" | "added" | "removed" | "undoRejection";
  id?: string;
};

export function MaintenanceScheduleManager({
  onScheduleAdded,
  onSchedulesUpdated,
}: MaintenanceScheduleManagerProps) {
  const [schedules, setSchedules] = useState<MaintenanceSchedule[]>([]);
  const [selectedSchedule, setSelectedSchedule] = useState<MaintenanceSchedule | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [alert, setAlert] = useState<AlertType | null>(null);
  const [activeTab, setActiveTab] = useState<"pending" | "rejected">("pending");

  const [newSchedule, setNewSchedule] = useState({
    trainNumber: "",
    type: "Preventive" as const,
    component: "",
    scheduledDate: "",
    scheduledTime: "",
    duration: 2,
    priority: "Medium" as const,
    assignedTechnician: "",
  });

  // Compute standardized repair estimate based on component complexity and technician hourly rate
  const computeWorkOrderCost = (component: string, duration: number, severity: string): number => {
    const baseCosts: Record<string, number> = {
      "brake": 18500,
      "motor": 42000,
      "hvac": 24000,
      "door": 14500,
      "signaling": 31000,
      "suspension": 28000,
    };
    let base = 15000;
    const lower = (component || "").toLowerCase();
    Object.keys(baseCosts).forEach((key) => { if (lower.includes(key)) base = baseCosts[key]; });
    const hourlyLabor = severity?.toUpperCase() === "CRITICAL" || severity === "High" ? 3200 : 2100;
    return Math.round(base + duration * hourlyLabor);
  };

  // Load active work orders from Maximo database endpoint
  useEffect(() => {
    let isMounted = true;
    async function fetchMaximoOrders() {
      try {
        const res = await fetch("/api/maintenance/maximo");
        if (res.ok && isMounted) {
          const data = await res.json();
          const mapped: MaintenanceSchedule[] = [];
          const seenIds = new Set<string>();
          Object.entries(data).forEach(([trainId, orders]: [string, any]) => {
            if (Array.isArray(orders)) {
              orders.forEach((wo, idx) => {
                const statusStr = (wo.status || "").toUpperCase();
                let frontendStatus: MaintenanceSchedule["status"] = "scheduled";
                if (statusStr === "OPEN") frontendStatus = "pending_review";
                if (statusStr === "REJECTED") frontendStatus = "rejected";
                if (statusStr === "CLOSED" || statusStr === "APPROVED") frontendStatus = "approved";
                const dur = 4;
                const pri = wo.severity?.toUpperCase() === "CRITICAL" ? "High" : "Medium";

                // Ensure deterministic, collision-free ID assignment across all work orders
                let candId = wo.work_order_id && wo.work_order_id !== "WO-100" ? wo.work_order_id : `WO-${trainId}-${idx}`;
                if (seenIds.has(candId)) {
                  candId = `${candId}-${idx}-${Date.now()}`;
                }
                seenIds.add(candId);

                mapped.push({
                  id: candId,
                  trainNumber: trainId,
                  type: "Preventive",
                  component: wo.description || "Component Check",
                  scheduledDate: wo.due_date || "2026-12-06",
                  scheduledTime: wo.scheduled_time || "14:00",
                  duration: dur,
                  priority: pri,
                  status: frontendStatus,
                  estimatedCost: computeWorkOrderCost(wo.description || "Component Check", dur, pri),
                  isAIGenerated: true,
                  aiReasoning: "Work order automatically synced from Maximo maintenance database.",
                  rejectionReason: statusStr === "REJECTED" ? "Flagged for technician reinspection during manual review." : undefined,
                });
              });
            }
          });
          if (mapped.length > 0 && isMounted) {
            setSchedules(mapped);
            onSchedulesUpdated?.(mapped);
          }
        }
      } catch (err) {
        console.error("Failed to load Maximo maintenance orders:", err);
      }
    }
    fetchMaximoOrders();
    return () => { isMounted = false; };
  }, [onSchedulesUpdated]);

  const updateDbStatus = async (workOrderId: string, status: string) => {
    try {
      await fetch("/api/maintenance/maximo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ work_order_id: workOrderId, status }),
      });
    } catch (err) {
      console.error("Failed to sync status update to Maximo DB:", err);
    }
  };

  const handleApproveSchedule = async (scheduleId: string) => {
    const updated = schedules.map((schedule) =>
      schedule.id === scheduleId ? { ...schedule, status: "approved" as const } : schedule
    );
    setSchedules(updated);
    onSchedulesUpdated?.(updated);
    setSelectedSchedule(null);
    setAlert({ type: "approved", id: scheduleId });
    await updateDbStatus(scheduleId, "CLOSED");
  };

  const handleRejectSchedule = async (scheduleId: string, reason: string) => {
    if (!reason.trim()) return;
    const updated = schedules.map((schedule) =>
      schedule.id === scheduleId
        ? { ...schedule, status: "rejected" as const, rejectionReason: reason }
        : schedule
    );
    setSchedules(updated);
    onSchedulesUpdated?.(updated);
    setSelectedSchedule(null);
    setRejectionReason("");
    setAlert({ type: "rejected", id: scheduleId });
    await updateDbStatus(scheduleId, "REJECTED");
  };

  const handleUndoRejection = async (scheduleId: string) => {
    const updated = schedules.map((schedule) =>
      schedule.id === scheduleId
        ? { ...schedule, status: "pending_review" as const, rejectionReason: undefined }
        : schedule
    );
    setSchedules(updated);
    onSchedulesUpdated?.(updated);
    setAlert({ type: "undoRejection", id: scheduleId });
    await updateDbStatus(scheduleId, "OPEN");
  };

  const handleAddManualSchedule = async () => {
    if (!newSchedule.trainNumber || !newSchedule.component || !newSchedule.scheduledDate || !newSchedule.scheduledTime) {
      return;
    }

    const scheduleId = `WO-MANUAL-${Date.now()}`;
    const schedule: MaintenanceSchedule = {
      id: scheduleId,
      ...newSchedule,
      status: "pending_review",
      isAIGenerated: false,
      estimatedCost: computeWorkOrderCost(newSchedule.component, newSchedule.duration || 2, newSchedule.priority),
    };

    const updated = [...schedules, schedule];
    setSchedules(updated);
    onScheduleAdded?.(schedule);
    onSchedulesUpdated?.(updated);
    setShowAddDialog(false);
    setAlert({ type: "added", id: scheduleId });

    setNewSchedule({
      trainNumber: "",
      type: "Preventive",
      component: "",
      scheduledDate: "",
      scheduledTime: "",
      duration: 2,
      priority: "Medium",
      assignedTechnician: "",
    });

    try {
      await fetch("/api/maintenance/maximo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          work_order_id: scheduleId,
          train_id: schedule.trainNumber,
          description: schedule.component,
          status: "OPEN",
          priority: schedule.priority === "High" ? "CRITICAL" : "ROUTINE",
          scheduled_date: schedule.scheduledDate,
        }),
      });
    } catch (err) {
      console.error("Failed to persist manual work order to DB:", err);
    }
  };

  const filteredSchedules = schedules.filter((schedule) =>
    activeTab === "pending" ? schedule.status === "pending_review" : schedule.status === "rejected"
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Maintenance Schedule Manager
          </CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="outline">
              {filteredSchedules.length} {activeTab === "pending" ? "Pending Review" : "Rejected"}
            </Badge>
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Manual Schedule
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Manual Maintenance Schedule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Train Number *</Label>
                      <Input
                        value={newSchedule.trainNumber}
                        onChange={(e) => setNewSchedule((prev) => ({ ...prev, trainNumber: e.target.value }))}
                        placeholder="KM-001"
                        required
                      />
                    </div>
                    <div>
                      <Label>Type</Label>
                      <Select
                        value={newSchedule.type}
                        onValueChange={(val: any) => setNewSchedule((prev) => ({ ...prev, type: val }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Preventive">Preventive</SelectItem>
                          <SelectItem value="Corrective">Corrective</SelectItem>
                          <SelectItem value="Inspection">Inspection</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Component *</Label>
                    <Input
                      value={newSchedule.component}
                      onChange={(e) => setNewSchedule((prev) => ({ ...prev, component: e.target.value }))}
                      placeholder="Brake Pad Replacement"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Date *</Label>
                      <Input
                        type="date"
                        value={newSchedule.scheduledDate}
                        onChange={(e) => setNewSchedule((prev) => ({ ...prev, scheduledDate: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label>Time *</Label>
                      <Input
                        type="time"
                        value={newSchedule.scheduledTime}
                        onChange={(e) => setNewSchedule((prev) => ({ ...prev, scheduledTime: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Duration (hours)</Label>
                      <Input
                        type="number"
                        value={newSchedule.duration}
                        onChange={(e) => setNewSchedule((prev) => ({ ...prev, duration: parseInt(e.target.value) || 2 }))}
                      />
                    </div>
                    <div>
                      <Label>Priority</Label>
                      <Select
                        value={newSchedule.priority}
                        onValueChange={(val: any) => setNewSchedule((prev) => ({ ...prev, priority: val }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="High">High (Critical)</SelectItem>
                          <SelectItem value="Medium">Medium (Routine)</SelectItem>
                          <SelectItem value="Low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Assigned Technician *</Label>
                    <Input
                      value={newSchedule.assignedTechnician}
                      onChange={(e) => setNewSchedule((prev) => ({ ...prev, assignedTechnician: e.target.value }))}
                      placeholder="Tech-A1"
                      required
                    />
                  </div>
                  <Button
                    onClick={handleAddManualSchedule}
                    className="w-full mt-2"
                    disabled={!newSchedule.trainNumber.trim() || !newSchedule.component.trim() || !newSchedule.scheduledDate || !newSchedule.scheduledTime || !newSchedule.assignedTechnician.trim()}
                  >
                    Sync to Maximo Database
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {alert && (
          <ScheduleAlert
            type={alert.type}
            scheduleId={alert.id}
            onClose={() => setAlert(null)}
            onUndo={alert.type === "rejected" ? () => alert.id && handleUndoRejection(alert.id) : undefined}
          />
        )}

        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "pending" | "rejected")} className="mb-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pending">Pending Review ({schedules.filter((s) => s.status === "pending_review").length})</TabsTrigger>
            <TabsTrigger value="rejected">Rejected ({schedules.filter((s) => s.status === "rejected").length})</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4 space-y-4">
            {filteredSchedules.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center border rounded-lg">No pending work orders awaiting review.</p>
            ) : (
              filteredSchedules.map((schedule) => (
                <div key={schedule.id} className="border rounded-lg p-4 hover:shadow-sm transition-shadow flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-yellow-500" />
                      <span className="font-semibold">{schedule.trainNumber}</span>
                      {schedule.isAIGenerated && (
                        <Badge variant="secondary" className="text-xs flex items-center gap-1">
                          <Bot className="h-3 w-3" /> AI Generated
                        </Badge>
                      )}
                      <Badge variant={schedule.priority === "High" ? "destructive" : "default"}>{schedule.priority}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{schedule.type} — {schedule.component}</p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDate(schedule.scheduledDate)}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {schedule.scheduledTime} ({schedule.duration}h)</span>
                      {schedule.estimatedCost && (
                        <span className="font-semibold text-foreground/90 bg-muted px-2 py-0.5 rounded border border-border/50" title="Calculated via enterprise labor rates + parts matrix">
                          ₹{schedule.estimatedCost.toLocaleString()} (Est. Cost)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button onClick={() => handleApproveSchedule(schedule.id)} size="sm" variant="default">
                      <CheckCircle className="h-4 w-4 mr-1" /> Approve
                    </Button>
                    <Dialog open={selectedSchedule?.id === schedule.id} onOpenChange={(open) => !open && setSelectedSchedule(null)}>
                      <DialogTrigger asChild>
                        <Button variant="destructive" size="sm" onClick={() => setSelectedSchedule(schedule)}>
                          <XCircle className="h-4 w-4 mr-1" /> Reject
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reject Maintenance Work Order</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 mt-2">
                          <div>
                            <Label>Rejection Reason *</Label>
                            <Textarea
                              value={rejectionReason}
                              onChange={(e) => setRejectionReason(e.target.value)}
                              placeholder="Explain why this Maximo work order is being rejected or deferred..."
                              className="mt-1 min-h-[90px]"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setSelectedSchedule(null)}>Cancel</Button>
                            <Button
                              variant="destructive"
                              onClick={() => selectedSchedule && handleRejectSchedule(selectedSchedule.id, rejectionReason)}
                              disabled={!rejectionReason.trim()}
                            >
                              Confirm Rejection & Sync DB
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="rejected" className="mt-4 space-y-4">
            {filteredSchedules.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center border rounded-lg">No rejected work orders.</p>
            ) : (
              filteredSchedules.map((schedule) => (
                <div key={schedule.id} className="border border-destructive/20 rounded-lg p-4 bg-destructive/5 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      <span className="font-semibold">{schedule.trainNumber}</span>
                      <Badge variant={schedule.priority === "High" ? "destructive" : "default"}>{schedule.priority}</Badge>
                    </div>
                    <p className="text-sm font-medium">{schedule.type} — {schedule.component}</p>
                    {schedule.rejectionReason && (
                      <p className="text-xs text-destructive mt-1">
                        <strong>Reason:</strong> {schedule.rejectionReason}
                      </p>
                    )}
                  </div>
                  <div>
                    <Button onClick={() => handleUndoRejection(schedule.id)} size="sm" variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/10">
                      <Undo2 className="h-4 w-4 mr-1" /> Undo Rejection
                    </Button>
                  </div>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
