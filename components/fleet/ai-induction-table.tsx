"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Info } from "lucide-react"
import { useEffect, useState } from "react"

interface TrainData {
  id: string
  trainNumber: string
  currentStatus: "Service" | "Standby" | "Maintenance"
  location: string
  nextService: string
  aiRecommendation: string
  aiReasoning: string
}

const initialData: TrainData[] = [
  {
    id: "1",
    trainNumber: "T-001",
    currentStatus: "Service",
    location: "Aluva Station",
    nextService: "14:30",
    aiRecommendation: "Deploy to Main Line",
    aiReasoning: "Optimal performance metrics (94.5% health), no maintenance required",
  },
  {
    id: "2",
    trainNumber: "T-002",
    currentStatus: "Standby",
    location: "Muttom Depot Bay 2",
    nextService: "15:00",
    aiRecommendation: "Deploy to Edapally Peak Line",
    aiReasoning: "High crowd demand predicted at Edapally (5,180 passengers/hr)",
  },
  {
    id: "3",
    trainNumber: "T-003",
    currentStatus: "Maintenance",
    location: "Workshop Bay 5",
    nextService: "16:45",
    aiRecommendation: "Hold for Brake Service",
    aiReasoning: "Pneumatic friction brake health degraded to 42%. Work order WO-901 active",
  },
  {
    id: "4",
    trainNumber: "T-004",
    currentStatus: "Service",
    location: "MG Road Station",
    nextService: "14:15",
    aiRecommendation: "Continue Service",
    aiReasoning: "All systems nominal (92% health), passenger load within optimal range",
  },
]

export function AIInductionTable() {
  const [isVisible, setIsVisible] = useState(false)
  const [trains, setTrains] = useState<TrainData[]>(initialData)

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 300)
    
    async function fetchInductionPlan() {
      try {
        const res = await fetch("/api/optimization/deploy")
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data) && data.length > 0) {
            const mapped: TrainData[] = data.map((t: any, idx: number) => ({
              id: t.id || String(idx + 1),
              trainNumber: t.id ? (t.id.startsWith("T-") ? t.id : `T-${t.id}`) : `T-00${idx + 1}`,
              currentStatus: (t.status === "Maintenance" ? "Maintenance" : t.status === "Standby" ? "Standby" : "Service") as any,
              location: t.currentStation || "Muttom Depot",
              nextService: "14:30",
              aiRecommendation: t.status === "Service" ? "Deploy to Line 1" : t.status === "Maintenance" ? "Scheduled Inspection" : "Standby Reserve",
              aiReasoning: t.status === "Service" ? "Optimized by FDGA-v2 algorithm for peak demand" : "Assigned based on health decay matrix"
            }))
            setTrains(mapped)
          }
        }
      } catch (err) {
        console.error("Error loading induction plan:", err)
      }
    }

    fetchInductionPlan()
    return () => clearTimeout(timer)
  }, [])

  const getStatusBadge = (status: TrainData["currentStatus"]) => {
    const variants = {
      Service: "default",
      Standby: "secondary",
      Maintenance: "destructive",
    } as const

    return (
      <Badge variant={variants[status] || "default"} className="font-medium">
        {status}
      </Badge>
    )
  }

  return (
    <div className={`transition-all duration-500 ${isVisible ? "animate-fade-in" : "opacity-0"}`}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Train Number</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Next Service</TableHead>
            <TableHead>AI Recommendation</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {trains.map((train, index) => (
            <TableRow
              key={train.id}
              className={`transition-all duration-300 hover:bg-muted/50 ${isVisible ? "animate-slide-in" : "opacity-0"}`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <TableCell className="font-medium">{train.trainNumber}</TableCell>
              <TableCell>{getStatusBadge(train.currentStatus)}</TableCell>
              <TableCell>{train.location}</TableCell>
              <TableCell>{train.nextService}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span>{train.aiRecommendation}</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground hover:text-primary cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">{train.aiReasoning}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

