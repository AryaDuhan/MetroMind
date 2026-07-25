"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  Calendar,
  Clock,
  Wrench,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { getHealthTier, HealthTier } from "@/lib/health-utils";

export interface TrainHealthItem {
  trainNumber: string;
  components: {
    brakes: HealthTier;
    doors: HealthTier;
    hvac: HealthTier;
    motor: HealthTier;
    suspension: HealthTier;
    signaling: HealthTier;
  };
  rawScores: Record<string, number>;
  rawOverall?: number;
  lastMaintenance: string;
  nextMaintenance: string;
  totalMileage: number | string;
  serviceStatus: string;
}

function scoreToStatus(score: number): HealthTier {
  return getHealthTier(score);
}

const componentLabels = {
  brakes: "Brake System",
  doors: "Door Mechanism",
  hvac: "HVAC System",
  motor: "Motor Assembly",
  suspension: "Suspension System",
  signaling: "Signaling Control",
};

const healthColors = {
  excellent: "bg-green-500 hover:bg-green-600",
  good: "bg-blue-500 hover:bg-blue-600",
  warning: "bg-yellow-500 hover:bg-yellow-600",
  critical: "bg-red-500 hover:bg-red-600",
  maintenance: "bg-gray-500 hover:bg-gray-600",
};

const getStatusButtonColor = (status: string) => {
  switch (status) {
    case "excellent":
      return "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700";
    case "good":
      return "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-700";
    case "warning":
      return "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700";
    case "critical":
      return "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-900/30 dark:text-gray-400 dark:border-gray-700";
  }
};

const getProgressBarColor = (status: string) => {
  switch (status) {
    case "excellent":
      return "bg-green-500";
    case "good":
      return "bg-blue-500";
    case "warning":
      return "bg-yellow-500";
    case "critical":
      return "bg-red-500";
    default:
      return "bg-gray-500";
  }
};

const getServiceStatusColor = (status: string) => {
  switch (status) {
    case "active":
      return "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700";
    case "standby":
      return "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700";
    case "maintenance":
      return "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-900/30 dark:text-gray-400 dark:border-gray-700";
  }
};

const getRelativeTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return "1 day";
  if (diffDays < 7) return `${diffDays} days`;
  if (diffDays < 14) return "1 week";
  if (diffDays < 21) return "2 weeks";
  if (diffDays < 30) return "3 weeks";
  if (diffDays < 60) return "1 month";
  return `${Math.floor(diffDays / 30)} months`;
};

const getRelativeTimeText = (dateString: string, isPast: boolean) => {
  const relativeTime = getRelativeTime(dateString);
  return isPast ? `${relativeTime} ago` : `in ${relativeTime}`;
};

const healthScores = {
  excellent: 95,
  good: 75,
  warning: 45,
  critical: 15,
  maintenance: 0,
};

export function TrainHealthMatrix() {
  const [trains, setTrains] = useState<TrainHealthItem[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<TrainHealthItem | null>(
    null,
  );
  const [fetchStatus, setFetchStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    let isMounted = true;
    async function fetchTrainHealth() {
      try {
        const [healthRes, maximoRes] = await Promise.all([
          fetch("/api/maintenance/health").catch(() => null),
          fetch("/api/maintenance/maximo").catch(() => null),
        ]);
        if (healthRes && healthRes.ok && isMounted) {
          const data: Record<string, any> = await healthRes.json();
          const maximoData: Record<string, any[]> = maximoRes?.ok
            ? await maximoRes.json().catch(() => ({}))
            : {};

          if (data && typeof data === "object") {
            const parsedList: TrainHealthItem[] = Object.values(data).map(
              (item, idx) => {
                const comp = item.current_status?.components || {};
                const trainId =
                  item.train_id || `T-${String(idx + 1).padStart(3, "0")}`;
                const orders = maximoData[trainId] || [];

                const rawScores = {
                  brakes: Number(comp.brakes ?? 90),
                  doors: Number(comp.doors ?? 90),
                  hvac: Number(comp.hvac ?? 90),
                  motor: Number(comp.motor ?? 90),
                  suspension: Number(comp.suspension ?? 90),
                  signaling: Number(comp.signaling ?? 90),
                };

                // Ensure single source of truth: aggregate score equals exact arithmetic mean of visible component cells
                const scoreValues = Object.values(rawScores);
                const computedOverall = scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length;

                // Extract real work order due dates when available in Maximo PostgreSQL DB
                const latestWo = orders[0];
                const due = latestWo?.due_date
                  ? latestWo.due_date
                  : "No active Maximo order";
                const lastSrv = latestWo?.completed_date
                  ? latestWo.completed_date
                  : "Standard Fleet Baseline";

                return {
                  trainNumber: trainId,
                  components: {
                    brakes: scoreToStatus(rawScores.brakes),
                    doors: scoreToStatus(rawScores.doors),
                    hvac: scoreToStatus(rawScores.hvac),
                    motor: scoreToStatus(rawScores.motor),
                    suspension: scoreToStatus(rawScores.suspension),
                    signaling: scoreToStatus(rawScores.signaling),
                  },
                  rawScores,
                  rawOverall: computedOverall,
                  lastMaintenance: lastSrv,
                  nextMaintenance: due,
                  totalMileage: item.mileage || "Data Not Available",
                  serviceStatus:
                    getHealthTier(computedOverall) === "critical"
                      ? "maintenance"
                      : getHealthTier(computedOverall) === "warning"
                        ? "standby"
                        : "active",
                };
              },
            );
            setTrains(parsedList);
            setFetchStatus("success");
          } else {
            setFetchStatus("error");
          }
        } else if (isMounted) {
          setFetchStatus("error");
        }
      } catch (err) {
        if (isMounted) setFetchStatus("error");
        console.error(
          "Failed to load DB train health matrix or work orders:",
          err,
        );
      }
    }
    fetchTrainHealth();
    return () => {
      isMounted = false;
    };
  }, []);

  const getOverallHealth = (train: TrainHealthItem) => {
    if (typeof train.rawOverall === "number")
      return Math.round(train.rawOverall);
    if (train.rawScores && Object.keys(train.rawScores).length > 0) {
      const scores = Object.values(train.rawScores);
      return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    }
    return 85;
  };

  const getHealthIcon = (score: number) => {
    const tier = getHealthTier(score);
    if (tier === "excellent")
      return <CheckCircle className="h-4 w-4 text-emerald-500" />;
    if (tier === "good") return <Clock className="h-4 w-4 text-blue-500" />;
    if (tier === "warning")
      return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    return <Wrench className="h-4 w-4 text-red-500" />;
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Train Health Matrix
            {fetchStatus === "error" ? (
              <Badge variant="outline" className="ml-2 bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30">
                Connection Offline (Fallback Mode)
              </Badge>
            ) : fetchStatus === "loading" ? (
              <Badge variant="secondary" className="ml-2 animate-pulse">
                Syncing Telemetry...
              </Badge>
            ) : (
              <Badge variant="outline" className="ml-2 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                {trains.length} Trains (Live DB)
              </Badge>
            )}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Color-coded health status for all train components sourced from
            database. Click on train names for detailed view.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Legend */}
            <div className="flex flex-wrap gap-4 p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-500 rounded-sm"></div>
                <span className="text-sm">Excellent</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-500 rounded-sm"></div>
                <span className="text-sm">Good</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-yellow-500 rounded-sm"></div>
                <span className="text-sm">Warning</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500 rounded-sm"></div>
                <span className="text-sm">Critical</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-500 rounded-sm"></div>
                <span className="text-sm">Maintenance</span>
              </div>
            </div>

            {/* Matrix Header */}
            <div className="grid grid-cols-8 gap-2 items-center">
              <div className="font-medium text-sm">Train</div>
              {Object.values(componentLabels).map((label) => (
                <div key={label} className="font-medium text-sm text-center">
                  {label}
                </div>
              ))}
              <div className="font-medium text-sm text-center">Overall</div>
            </div>

            {/* Matrix Rows */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {trains.map((train) => {
                const overallHealth = getOverallHealth(train);
                return (
                  <div
                    key={train.trainNumber}
                    className="grid grid-cols-8 gap-2 items-center py-1"
                  >
                    <button
                      onClick={() => setSelectedTrain(train)}
                      className="text-sm font-medium text-left hover:text-primary transition-colors cursor-pointer"
                    >
                      {train.trainNumber}
                    </button>
                    {Object.entries(train.components).map(
                      ([component, status]) => (
                        <div
                          key={component}
                          className={`train-health-cell ${
                            healthColors[status as keyof typeof healthColors]
                          } mx-auto`}
                          title={`${
                            componentLabels[
                              component as keyof typeof componentLabels
                            ]
                          }: ${status}`}
                        />
                      ),
                    )}
                    <div className="flex items-center justify-center gap-1">
                      {getHealthIcon(overallHealth)}
                      <span className="text-xs font-medium">
                        {overallHealth}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Train View Dialog */}
      <Dialog
        open={!!selectedTrain}
        onOpenChange={() => setSelectedTrain(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5" />
              {selectedTrain?.trainNumber} - Detailed Health Overview
            </DialogTitle>
          </DialogHeader>

          {selectedTrain && (
            <div className="space-y-6">
              {/* Overall Status */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="border-2 border-gray-300 dark:border-gray-600">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Last Service Record
                      </span>
                    </div>
                    <p className="text-base font-bold mt-1 text-foreground">
                      {selectedTrain.lastMaintenance.includes("-")
                        ? formatDate(selectedTrain.lastMaintenance)
                        : selectedTrain.lastMaintenance}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedTrain.lastMaintenance.includes("-")
                        ? getRelativeTimeText(
                            selectedTrain.lastMaintenance,
                            true,
                          )
                        : "Maximo standard baseline"}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-2 border-gray-300 dark:border-gray-600">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Next Maximo Due Date
                      </span>
                    </div>
                    <p className="text-base font-bold mt-1 text-foreground">
                      {selectedTrain.nextMaintenance.includes("-")
                        ? formatDate(selectedTrain.nextMaintenance)
                        : selectedTrain.nextMaintenance}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedTrain.nextMaintenance.includes("-")
                        ? getRelativeTimeText(
                            selectedTrain.nextMaintenance,
                            false,
                          )
                        : "No immediate Maximo order"}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-2 border-gray-300 dark:border-gray-600">
                  <CardContent className="p-4">
                    <div
                      className="flex items-center gap-1.5"
                      title="Mileage approximated from cumulative operational schedule loops when physical odometer feed is unattached"
                    >
                      <Wrench className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        Est. Operational Mileage
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      {typeof selectedTrain.totalMileage === "number" ? `${selectedTrain.totalMileage.toLocaleString()} km` : selectedTrain.totalMileage ?? "Data Not Available"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Route simulation model
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Component Health Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Component Health Status
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(selectedTrain.components).map(
                    ([component, status]) => {
                      const score = Math.round(
                        selectedTrain.rawScores?.[component] ?? healthScores[status as keyof typeof healthScores] ?? 85
                      );
                      return (
                        <Card
                          key={component}
                          className="border-2 border-gray-300 dark:border-gray-600"
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium">
                                {
                                  componentLabels[
                                    component as keyof typeof componentLabels
                                  ] || component.toUpperCase()
                                }
                              </span>
                              <Badge
                                className={`border ${getStatusButtonColor(
                                  status,
                                )}`}
                                variant="outline"
                              >
                                {status}
                              </Badge>
                            </div>
                            <div className="space-y-2">
                              <div className="relative">
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 border border-gray-300 dark:border-gray-600">
                                  <div
                                    className={`h-2 rounded-full transition-all duration-300 ${getProgressBarColor(
                                      status,
                                    )}`}
                                    style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                                  />
                                </div>
                              </div>
                              <div className="flex justify-between text-sm text-muted-foreground">
                                <span>Health Score</span>
                                <span>{score}%</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    },
                  )}
                </div>
              </div>

              {/* Service Status */}
              <Card className="border-2 border-gray-300 dark:border-gray-600">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Current Service Status</span>
                    <Badge
                      className={`border ${getServiceStatusColor(
                        selectedTrain.serviceStatus,
                      )}`}
                      variant="outline"
                    >
                      {selectedTrain.serviceStatus}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
