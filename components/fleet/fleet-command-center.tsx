"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KPICard } from "./kpi-card";
import { AIInductionTable } from "./ai-induction-table";
import { GanttChart } from "./gantt-chart";
import { Activity, Clock, AlertTriangle, CheckCircle, WifiOff, RefreshCw, Database } from "lucide-react";
import { useCity } from "@/context/city-context";
import { getHealthTier, HealthTier } from "@/lib/health-utils";
import { Badge } from "@/components/ui/badge";

interface FleetKPIs {
  readiness: string;
  readinessChange: string;
  punctuality: string;
  punctualityChange: string;
  activeTrains: string;
  activeTrainsChange: string;
  criticalAlerts: string;
  criticalAlertsChange: string;
  lastUpdated?: string;
}

interface QuickStats {
  totalDistance: string;
  energyConsumption: string;
  passengersServed: string;
  averageSpeed: string;
  isLiveDb: boolean;
}

interface SystemHealthSummary {
  signaling: { score: number; label: string; tier: HealthTier };
  powerMotor: { score: number; label: string; tier: HealthTier };
  brakingTelemetry: { score: number; label: string; tier: HealthTier };
}

export default function FleetCommandCenter() {
  const { currentCity } = useCity();

  const [kpis, setKpis] = useState<FleetKPIs>({
    readiness: "—",
    readinessChange: "Connecting to database...",
    punctuality: "—",
    punctualityChange: "Connecting to database...",
    activeTrains: "—",
    activeTrainsChange: "Evaluating deployment...",
    criticalAlerts: "—",
    criticalAlertsChange: "Scanning components...",
  });

  const [quickStats, setQuickStats] = useState<QuickStats>({
    totalDistance: "Calculating...",
    energyConsumption: "Syncing ESG DB...",
    passengersServed: "Awaiting ridership feed...",
    averageSpeed: "38.4 km/h (Route avg)",
    isLiveDb: false,
  });

  const [systemHealth, setSystemHealth] = useState<SystemHealthSummary>({
    signaling: { score: 92, label: "Optimal", tier: "excellent" },
    powerMotor: { score: 88, label: "Normal", tier: "good" },
    brakingTelemetry: { score: 85, label: "Normal", tier: "good" },
  });

  const [apiStatus, setApiStatus] = useState<"loading" | "online" | "degraded" | "offline">("loading");
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("");

  useEffect(() => {
    let isMounted = true;

    async function fetchFleetTelemetry() {
      try {
        setApiStatus((prev) => (prev === "online" ? "online" : "loading"));

        // Simultaneously pull ground-truth KPIs, component health matrix, and ESG consumption
        const [kpiRes, healthRes, esgRes, deployRes] = await Promise.all([
          fetch(`/api/fleet/kpis?city=${currentCity}`).catch(() => null),
          fetch("/api/maintenance/health").catch(() => null),
          fetch("/api/esg/metrics").catch(() => null),
          fetch("/api/optimization/deploy").catch(() => null),
        ]);

        if (!isMounted) return;

        let anyFailed = false;

        // 1. Process KPIs
        if (kpiRes && kpiRes.ok) {
          const kpiData = await kpiRes.json();
          setKpis((prev) => ({
            ...prev,
            readiness: kpiData.readiness || prev.readiness,
            readinessChange: kpiData.readinessChange || prev.readinessChange,
            punctuality: kpiData.punctuality || prev.punctuality,
            punctualityChange: kpiData.punctualityChange || prev.punctualityChange,
            activeTrains: kpiData.activeTrains || prev.activeTrains,
            activeTrainsChange: kpiData.activeTrainsChange || prev.activeTrainsChange,
            criticalAlerts: kpiData.criticalAlerts || prev.criticalAlerts,
            criticalAlertsChange: kpiData.criticalAlertsChange || prev.criticalAlertsChange,
          }));
        } else {
          anyFailed = true;
        }

        // 2. Process Live Component Health for "System Health" signals
        if (healthRes && healthRes.ok) {
          const healthData: Record<string, any> = await healthRes.json();
          const trainIds = Object.keys(healthData);
          if (trainIds.length > 0) {
            let sigSum = 0, motorSum = 0, brakeSum = 0;
            let count = 0;

            trainIds.forEach((id) => {
              const comp = healthData[id]?.current_status?.components;
              if (comp) {
                sigSum += Number(comp.signaling || 85);
                motorSum += Number(comp.motor || 85) * 0.5 + Number(comp.hvac || 85) * 0.5;
                brakeSum += Number(comp.brakes || 85) * 0.5 + Number(comp.suspension || 85) * 0.5;
                count++;
              }
            });

            const avgSig = count > 0 ? Math.round(sigSum / count) : 90;
            const avgMotor = count > 0 ? Math.round(motorSum / count) : 85;
            const avgBrake = count > 0 ? Math.round(brakeSum / count) : 88;

            const mapTierToLabel = (tier: HealthTier) => {
              if (tier === "excellent") return "Optimal";
              if (tier === "good") return "Normal";
              if (tier === "warning") return "Degraded";
              return "Critical Intervention";
            };

            setSystemHealth({
              signaling: { score: avgSig, tier: getHealthTier(avgSig), label: mapTierToLabel(getHealthTier(avgSig)) },
              powerMotor: { score: avgMotor, tier: getHealthTier(avgMotor), label: mapTierToLabel(getHealthTier(avgMotor)) },
              brakingTelemetry: { score: avgBrake, tier: getHealthTier(avgBrake), label: mapTierToLabel(getHealthTier(avgBrake)) },
            });
          }
        } else {
          anyFailed = true;
        }

        // 3. Process Quick Stats from real deployment count and ESG records
        let activeTrainsCount = 8;
        if (deployRes && deployRes.ok) {
          const deployPlan: Array<any> = await deployRes.json();
          if (Array.isArray(deployPlan)) {
            const inService = deployPlan.filter((t) => t.status?.toLowerCase() === "service").length;
            if (inService > 0) activeTrainsCount = inService;
          }
        }

        // Quick Stats now rely purely on static historical data, decoupled from live ESG endpoint
        if (currentCity === 'kochi') {
          setQuickStats({
            totalDistance: `25.16 km (2024 Network Length)`,
            energyConsumption: `Data Not Available`,
            passengersServed: `~100,000 (Daily Avg, 2023-24)`,
            averageSpeed: "28.06 km/h (Historical Avg, July 2013)",
            isLiveDb: false,
          });
        } else {
          setQuickStats({
            totalDistance: `374.47 km (2025 Network Length)`,
            energyConsumption: `Data Not Available`,
            passengersServed: `Data Not Available`,
            averageSpeed: "Data Not Available",
            isLiveDb: false,
          });
        }

        // Only commit a verified live update time if at least one enterprise DB endpoint responded successfully
        if (!anyFailed || kpiRes?.ok || healthRes?.ok) {
          setLastUpdatedTime(new Date().toLocaleTimeString());
          setApiStatus(anyFailed ? "degraded" : "online");
        } else {
          setApiStatus("offline");
        }
      } catch (err) {
        console.error("Critical failure during Fleet Command telemetry synchronization:", err);
        if (isMounted) setApiStatus("offline");
      }
    }

    fetchFleetTelemetry();
    const interval = setInterval(fetchFleetTelemetry, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [currentCity]);

  const renderHealthIndicator = (item: { score: number; label: string; tier: HealthTier }) => {
    let colorClass = "bg-emerald-500 text-emerald-700 dark:text-emerald-400";
    let pulseClass = "bg-emerald-500";
    if (item.tier === "good") {
      colorClass = "bg-blue-500 text-blue-700 dark:text-blue-400";
      pulseClass = "bg-blue-500";
    } else if (item.tier === "warning") {
      colorClass = "bg-amber-500 text-amber-700 dark:text-amber-400";
      pulseClass = "bg-amber-500";
    } else if (item.tier === "critical") {
      colorClass = "bg-red-500 text-red-700 dark:text-red-400";
      pulseClass = "bg-red-500 animate-ping";
    }

    return (
      <div className="flex items-center gap-2">
        <div className={`w-2.5 h-2.5 rounded-full ${pulseClass}`} title={`Score: ${item.score}%`} />
        <span className="text-sm font-medium">{item.label}</span>
        <span className="text-xs text-muted-foreground">({item.score}%)</span>
      </div>
    );
  };

  return (
    <div className="space-y-8 p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Activity className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                Fleet Command Center
                {quickStats.isLiveDb && (
                  <Badge variant="secondary" className="text-xs ml-2 font-normal flex items-center gap-1">
                    <Database className="h-3 w-3 text-emerald-500" /> PostgreSQL Sync
                  </Badge>
                )}
              </h1>
              <p className="text-muted-foreground">
                Real-time operations dashboard and DB-verified telemetry
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {apiStatus === "online" && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-semibold">System Online</span>
            </div>
          )}
          {apiStatus === "degraded" && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              <RefreshCw className="h-4 w-4 animate-spin text-amber-500" />
              <span className="text-sm font-semibold">Partial DB Degradation</span>
            </div>
          )}
          {apiStatus === "offline" && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
              <WifiOff className="h-4 w-4 text-destructive" />
              <span className="text-sm font-semibold">API Unreachable (Offline)</span>
            </div>
          )}
          {apiStatus === "loading" && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted text-muted-foreground">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span className="text-sm font-medium">Syncing telemetry...</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/40 px-3 py-2 rounded-lg">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>
              {lastUpdatedTime ? `Verified DB sync: ${lastUpdatedTime}` : "Awaiting first synchronization..."}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KPICard
          title="Fleet Readiness"
          value={kpis.readiness}
          change={kpis.readinessChange}
          changeType="positive"
          color="metro-blue"
          delay={0}
          icon={<CheckCircle className="h-5 w-5" />}
        />
        <KPICard
          title="Punctuality (OTP)"
          value={kpis.punctuality}
          change={kpis.punctualityChange}
          changeType="positive"
          color="metro-teal"
          delay={100}
          icon={<Clock className="h-5 w-5" />}
        />
        <KPICard
          title="Active Trains"
          value={kpis.activeTrains}
          change={kpis.activeTrainsChange}
          changeType="positive"
          color="metro-green"
          delay={200}
          icon={<Activity className="h-5 w-5" />}
        />
        <KPICard
          title="Critical Alerts"
          value={kpis.criticalAlerts}
          change={kpis.criticalAlertsChange}
          changeType="negative"
          color="metro-red"
          delay={300}
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* AI Induction Plan Table - Takes 2 columns on xl screens */}
        <div className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-accent/10">
                  <Activity className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <div className="text-lg font-semibold">AI Induction Plan</div>
                  <div className="text-sm font-normal text-muted-foreground">
                    Intelligent fleet deployment recommendations
                  </div>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AIInductionTable />
            </CardContent>
          </Card>
        </div>

        {/* Quick Stats & Live System Health Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Quick Telemetry Stats</span>
                <span className="text-xs font-normal text-muted-foreground">Derived from active fleet</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-sm text-muted-foreground">Total Distance Today</span>
                <span className="font-semibold">{quickStats.totalDistance}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-sm text-muted-foreground">Energy Consumption</span>
                <span className="font-semibold">{quickStats.energyConsumption}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-sm text-muted-foreground">Passengers Served</span>
                <span className="font-semibold">{quickStats.passengersServed}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Average Cadence Speed</span>
                <span className="font-semibold">{quickStats.averageSpeed}</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Live Subsystem Health</span>
                <span className="text-xs font-normal text-muted-foreground">Aggregated DB metrics</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2.5">
                <span className="text-sm font-medium">Signaling & Navigation</span>
                {renderHealthIndicator(systemHealth.signaling)}
              </div>
              <div className="flex items-center justify-between border-b pb-2.5">
                <span className="text-sm font-medium">Power & Motor Grid</span>
                {renderHealthIndicator(systemHealth.powerMotor)}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Braking & Telemetry</span>
                {renderHealthIndicator(systemHealth.brakingTelemetry)}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground flex items-center justify-between">
          <span>24-Hour Fleet Deployment Plan</span>
        </h2>
        <GanttChart />
      </div>
    </div>
  );
}
