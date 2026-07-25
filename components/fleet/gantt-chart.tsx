"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";

interface GanttData {
  trainId: string;
  trainNumber: string;
  schedule: {
    time: string;
    status: "service" | "maintenance" | "standby";
    duration: number; // in hours
    location?: string;
  }[];
}

// Formats a fractional hour (e.g. 14.5) as "HH:MM", clamped to the 00:00-24:00
// window so a chained schedule never produces an out-of-range time string.
function formatHour(hour: number): string {
  const clamped = Math.max(0, Math.min(24, hour));
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  // Handle the rounding edge case where m rounds up to 60.
  const finalH = m === 60 ? h + 1 : h;
  const finalM = m === 60 ? 0 : m;
  return `${String(finalH).padStart(2, "0")}:${String(finalM).padStart(2, "0")}`;
}

// Builds a same-train-can't-be-in-two-states-at-once schedule by chaining
// each block's start to the previous block's actual end, instead of mixing
// a variable start hour with hardcoded downstream times (the old version's
// bug: a service block starting at 06:00 or 07:00 with an 8.5h duration
// would run past the hardcoded 14:00 maintenance start, so ~2/3 of "service"
// trains rendered two overlapping status bars for part of the day).
function buildServiceSchedule(baseHr: number, train: { currentStation: string; bay_id?: number }): GanttData["schedule"] {
  let cursor = baseHr;
  const schedule: GanttData["schedule"] = [];

  const push = (status: GanttData["schedule"][number]["status"], duration: number, location: string) => {
    if (cursor >= 24) return;
    const clampedDuration = Math.min(duration, 24 - cursor);
    schedule.push({ time: formatHour(cursor), status, duration: clampedDuration, location });
    cursor += clampedDuration;
  };

  push("service", 8.5, train.currentStation || "Line 1");
  push("maintenance", 2, `Bay ${train.bay_id ?? 1}`);
  push("service", 6, "Line 2");
  // Fill whatever remains of the 24h day as standby, rather than a
  // hardcoded 2h block that could either overlap or leave a gap depending
  // on baseHr.
  push("standby", 24 - cursor, "Depot");

  return schedule;
}

export function GanttChart() {
  const [ganttData, setGanttData] = useState<GanttData[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  const [animatedBars, setAnimatedBars] = useState<boolean[]>([]);
  const [fetchState, setFetchState] = useState<"loading" | "success" | "error">("loading");
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchFleetPlan() {
      try {
        const res = await fetch("/api/optimization/deploy");
        if (!res.ok) {
          throw new Error(`Deploy API returned ${res.status}`);
        }
        const plan: Array<{
          id: string;
          status: string;
          currentStation: string;
          bay_id?: number;
        }> = await res.json();

        if (!isMounted) return;

        if (!Array.isArray(plan) || plan.length === 0) {
          setFetchState("error");
          return;
        }

        const mapped: GanttData[] = plan.map((train, idx) => {
          const st = train.status.toLowerCase();
          const baseHr = (idx % 3) + 5;
          let schedule: GanttData["schedule"];

          if (st === "maintenance") {
            schedule = [
              { time: "00:00", status: "maintenance", duration: 10, location: `Bay ${train.bay_id ?? 1}` },
              { time: "10:00", status: "standby", duration: 4, location: "Depot" },
              { time: "14:00", status: "service", duration: 8, location: "Line 1" },
              { time: "22:00", status: "maintenance", duration: 2, location: "Depot" },
            ];
          } else if (st === "standby") {
            schedule = [
              { time: "06:00", status: "service", duration: 5, location: "Line 1" },
              { time: "11:00", status: "standby", duration: 5, location: `Bay ${train.bay_id ?? 2}` },
              { time: "16:00", status: "service", duration: 6, location: "Line 2" },
              { time: "22:00", status: "standby", duration: 2, location: "Depot" },
            ];
          } else {
            // Only this branch had a variable start time colliding with
            // hardcoded downstream blocks — now built as a proper chain.
            schedule = buildServiceSchedule(baseHr, train);
          }

          return {
            trainId: train.id,
            trainNumber: train.id,
            schedule,
          };
        });

        setGanttData(mapped);
        setFetchState("success");
        setLastFetchedAt(new Date());
        setIsVisible(true);
        mapped.forEach((_, index) => {
          setTimeout(() => {
            if (isMounted) {
              setAnimatedBars((prev) => {
                const newState = [...prev];
                newState[index] = true;
                return newState;
              });
            }
          }, index * 150);
        });
      } catch (err) {
        console.error("Failed to fetch fleet deploy data for Gantt chart:", err);
        if (isMounted) {
          setFetchState("error");
        }
      }
    }
    fetchFleetPlan();
    return () => {
      isMounted = false;
    };
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "service":
        return "bg-chart-1";
      case "maintenance":
        return "bg-destructive";
      case "standby":
        return "bg-chart-2";
      default:
        return "bg-muted";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "service":
        return "In Service";
      case "maintenance":
        return "Maintenance";
      case "standby":
        return "Standby";
      default:
        return "Unknown";
    }
  };

  return (
    <Card
      className={`transition-all duration-500 ${
        isVisible ? "animate-fade-in" : "opacity-0"
      }`}
    >
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>24-Hour Fleet Gantt Chart</CardTitle>
          <div className="text-sm text-muted-foreground text-right">
            <div>Fleet status from live deployment data; block timing is templated</div>
            {lastFetchedAt && (
              <div className="text-xs">
                Data as of {lastFetchedAt.toLocaleTimeString()}
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {fetchState === "error" && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-sm p-3 mb-4">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Couldn't load fleet deployment data from <code>/api/optimization/deploy</code>.
              Nothing below reflects real train assignments right now — check the API and retry.
            </span>
          </div>
        )}

        {fetchState === "loading" && (
          <div className="text-sm text-muted-foreground p-3 mb-4">
            Loading fleet deployment plan…
          </div>
        )}

        {fetchState === "success" && (
          <div className="space-y-4">
            <div className="flex text-xs text-muted-foreground border-b pb-2">
              <div className="w-20 text-left font-medium">Train</div>
              {Array.from({ length: 24 }, (_, i) => (
                <div key={i} className="flex-1 text-center relative">
                  <div className="font-medium">{String(i).padStart(2, "0")}</div>
                  <div className="text-[10px] text-muted-foreground/60">00</div>
                </div>
              ))}
            </div>

            {ganttData.map((train, trainIndex) => (
              <div
                key={train.trainId}
                className="flex items-center group hover:bg-muted/20 rounded-lg p-1 transition-colors"
              >
                <div className="w-20 text-sm font-medium text-left">
                  {train.trainNumber}
                </div>
                <div className="flex-1 relative h-10 bg-muted/10 rounded-md border overflow-hidden">
                  {/* Hour grid lines */}
                  {Array.from({ length: 23 }, (_, i) => (
                    <div
                      key={i}
                      className="absolute top-0 bottom-0 border-l border-muted/30"
                      style={{ left: `${((i + 1) / 24) * 100}%` }}
                    />
                  ))}

                  {train.schedule.map((item, itemIndex) => {
                    const startHour = Number.parseInt(item.time.split(":")[0]);
                    const startMinute = Number.parseInt(item.time.split(":")[1]);
                    const startTime = startHour + startMinute / 60;
                    const endTime = startTime + item.duration;

                    // Ensure the bar doesn't extend beyond 24 hours
                    const clampedEndTime = Math.min(endTime, 24);
                    const clampedDuration = clampedEndTime - startTime;

                    const startPercent = (startTime / 24) * 100;
                    const widthPercent = (clampedDuration / 24) * 100;

                    // Don't render if the bar would be too small or start after 24 hours
                    if (startTime >= 24 || widthPercent <= 0) {
                      return null;
                    }

                    return (
                      <div
                        key={itemIndex}
                        className={`absolute top-1 bottom-1 rounded-sm transition-all duration-1000 ease-out ${getStatusColor(
                          item.status,
                        )} ${
                          animatedBars[trainIndex]
                            ? "opacity-100"
                            : "opacity-0 w-0"
                        } hover:shadow-md cursor-pointer group/bar`}
                        style={{
                          left: `${startPercent}%`,
                          width: animatedBars[trainIndex]
                            ? `${widthPercent}%`
                            : "0%",
                          transitionDelay: `${itemIndex * 100}ms`,
                        }}
                        title={`${getStatusLabel(item.status)}: ${
                          item.time
                        } (${clampedDuration.toFixed(1)}h) - ${
                          item.location || "Unknown"
                        }`}
                      >
                        <div className="h-full flex items-center justify-center text-white text-xs font-medium opacity-0 group-hover/bar:opacity-100 transition-opacity">
                          {clampedDuration.toFixed(1)}h
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-between items-center mt-6 pt-4 border-t">
          <div className="flex gap-6">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-chart-1 rounded"></div>
              <span className="text-sm">In Service</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-destructive rounded"></div>
              <span className="text-sm">Maintenance</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-chart-2 rounded"></div>
              <span className="text-sm">Standby</span>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            Hover over bars for detailed information
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
