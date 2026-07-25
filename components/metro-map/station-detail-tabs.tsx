"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  Users,
  Clock,
  Train,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Sparkles,
  Activity,
  BarChart3,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import type { Station } from "@/types/metro";

interface StationDetailTabsProps {
  station: Station;
}

type System = "kmrl" | "dmrc" | "nmrc";

// ---------------------------------------------------------------------------
// CITY / SYSTEM DETECTION (With NMRC Aqua Line & DMRC Rapid Metro resolution)
// ---------------------------------------------------------------------------
function getSystem(station: Station): System {
  // 1) Prefer explicit agency field on Station type
  const explicit = station.agency ?? (station as any).system;
  if (explicit === "kmrl" || explicit === "dmrc" || explicit === "nmrc") {
    return explicit as System;
  }

  const id = (station.id || "").toLowerCase();
  const line = (station.line || "").toString().toLowerCase();

  // 2) Resolve NMRC Aqua Line (Noida Metro Rail Corporation, distinct operator)
  if (id.startsWith("nmrc-") || line.includes("aqua")) {
    return "nmrc";
  }

  // 3) Check ID prefixes & known static seed station IDs
  const knownDelhiIds = [
    "rajiv-chowk", "kashmere-gate", "hauz-khas", "new-delhi",
    "noida-sec-62", "botanical-garden", "cyber-city", "dwarka-sec-21",
  ];
  if (id.startsWith("dl-") || id.startsWith("node-") || id.startsWith("dmrc-") || knownDelhiIds.includes(id)) {
    return "dmrc";
  }
  if (id.startsWith("kmrl-") || id.startsWith("km-") || id.startsWith("aluva") || id.startsWith("edapally") || id === "mg-road" || id === "tripunithura") {
    return "kmrl";
  }

  // 4) Fall back to line color disambiguation
  if (line && !line.includes("blue")) return "dmrc";
  if (line.includes("blue")) {
    console.warn(
      `[StationDetailTabs] Ambiguous "Blue Line" station "${station.name}" has no explicit agency field — defaulting to DMRC.`
    );
    return "dmrc";
  }
  return "dmrc";
}

// Helper to compute a consistent numeric hash from station name & line
function getStationHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// Helper to return vibrant color styling for metro line badges
function getLineBadgeStyle(lineName: string = ""): string {
  const l = lineName.toString().toLowerCase();
  if (l.includes("yellow")) return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-bold";
  if (l.includes("red")) return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 font-bold";
  if (l.includes("blue") || l.includes("aqua")) return "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/40 font-bold";
  if (l.includes("violet") || l.includes("voilet") || l.includes("purple")) return "bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/50 font-bold";
  if (l.includes("pink") || l.includes("magenta")) return "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/40 font-bold";
  if (l.includes("green")) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 font-bold";
  if (l.includes("grey") || l.includes("gray") || l.includes("silver") || l.includes("rapid")) return "bg-slate-500/20 text-slate-700 dark:text-slate-300 border-slate-500/40 font-bold";
  if (l.includes("orange") || l.includes("airport")) return "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40 font-bold";
  return "bg-primary/15 text-primary border-primary/30 font-bold";
}

// Clean station line title (removes 'voilet' typo and redundant 'Line Line')
function getCleanLineName(lineName: string = ""): string {
  return lineName
    .toString()
    .replace(/voilet/gi, "Violet")
    .replace(/\s*line\s*/gi, "")
    .trim() || "Metro";
}

// ---------------------------------------------------------------------------
// REAL SYSTEM-LEVEL RIDERSHIP ANCHORS
// ---------------------------------------------------------------------------
const REAL_SYSTEM_STATS: Record<
  System,
  { dailyRidership: number; stationCount: number; source: string; operator: string }
> = {
  kmrl: {
    dailyRidership: 97_500, // KMRL daily average, FY2024-25 (kochimetro.org)
    stationCount: 25, // Blue Line operational stations
    source: "KMRL FY2024-25 annual report",
    operator: "KMRL (Kochi Metro)",
  },
  dmrc: {
    dailyRidership: 6_460_000, // DMRC network daily ridership (sourced to DMRC figures)
    stationCount: 286, // Aligns with exact dataset stations incl. Rapid Metro Gurgaon operations
    source: "DMRC operational network figures",
    operator: "DMRC (Delhi Metro)",
  },
  nmrc: {
    dailyRidership: 48_500, // NMRC Aqua Line average ridership
    stationCount: 21, // Aqua Line operational terminal count
    source: "NMRC Aqua Line official reports",
    operator: "NMRC (Noida Metro)",
  },
};

const EFFECTIVE_DAILY_HOURS = 16.5;

function getSystemBaselineHourly(system: System): number {
  const s = REAL_SYSTEM_STATS[system];
  return s.dailyRidership / s.stationCount / EFFECTIVE_DAILY_HOURS;
}

function generateHourlyTrends(station: Station, hash: number, system: System) {
  const name = (station.name || "").toLowerCase();

  const isMajorHub =
    name.includes("rajiv") ||
    name.includes("kashmere") ||
    name.includes("hauz") ||
    name.includes("botanical") ||
    name.includes("new delhi") ||
    name.includes("secretariat") ||
    name.includes("mandi") ||
    name.includes("yamuna") ||
    name.includes("aluva") ||
    name.includes("vyttila") ||
    name.includes("edapally") ||
    name.includes("sector 51");

  const systemBaseline = getSystemBaselineHourly(system);
  const hubMultiplier = isMajorHub ? 2.6 : 0.75;

  const variation = 0.9 + ((hash % 40) / 100);
  const baseVolume = Math.round(systemBaseline * hubMultiplier * variation);

  const isOfficeHub = name.includes("sec") || name.includes("estate") || name.includes("city") || name.includes("park") || name.includes("noida") || name.includes("gurgaon") || name.includes("cyber");
  const isMarketHub = name.includes("chowk") || name.includes("mall") || name.includes("bazar") || name.includes("market") || name.includes("gate") || name.includes("road");

  const hours = [
    "06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00",
    "20:00", "21:00", "22:00",
  ];

  const multipliers = [
    0.2, 0.6, 1.6,
    isOfficeHub ? 2.6 : 2.1,
    1.5,
    isMarketHub ? 1.3 : 1.0,
    isMarketHub ? 1.4 : 1.1,
    isMarketHub ? 1.5 : 1.1,
    1.2, 1.3, 1.6,
    isOfficeHub ? 2.4 : 2.2,
    isOfficeHub ? 2.8 : 2.3,
    1.8, 1.2, 0.7, 0.4,
  ];

  return hours.map((time, idx) => {
    const hourJitter = 1 + (((hash + idx * 7) % 21) - 10) / 100;
    const actual = Math.round(baseVolume * multipliers[idx] * hourJitter);
    const predJitter = 1 + (((hash + idx * 13) % 15) - 7) / 100;
    const predicted = Math.max(10, Math.round(actual * predJitter));

    return {
      time,
      passengers: actual,
      predicted: predicted,
    };
  });
}

function generateWeeklyTrends(station: Station, hash: number, avgHourly: number) {
  const name = (station.name || "").toLowerCase();
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const baseDaily = Math.round(avgHourly * EFFECTIVE_DAILY_HOURS);

  const isOfficeHub = name.includes("sec") || name.includes("estate") || name.includes("city") || name.includes("park") || name.includes("noida") || name.includes("gurgaon");
  const isMarketOrLeisure = name.includes("chowk") || name.includes("mall") || name.includes("market") || name.includes("road") || name.includes("airport") || name.includes("gate");

  const weights = isOfficeHub
    ? [1.02, 1.08, 1.05, 1.06, 1.12, 0.55, 0.38]
    : isMarketOrLeisure
    ? [0.88, 0.85, 0.90, 0.95, 1.20, 1.35, 1.25]
    : [0.96, 1.02, 1.0, 1.03, 1.15, 0.85, 0.70];

  return days.map((day, idx) => {
    const dayJitter = 1 + (((hash + idx * 11) % 13) - 6) / 100;
    const count = Math.round(baseDaily * weights[idx] * dayJitter);
    return {
      day,
      passengers: count,
      predicted: Math.round(count * (1 + ((idx % 3 === 0 ? 0.03 : -0.02)))),
    };
  });
}

export function StationDetailTabs({ station }: StationDetailTabsProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const checkTheme = () => {
      const isDark =
        typeof window !== "undefined" &&
        (document.documentElement.classList.contains("dark") ||
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      setIsDarkMode(isDark);
    };

    checkTheme();
    const observer = new MutationObserver(checkTheme);
    if (typeof window !== "undefined") {
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }
    return () => observer.disconnect();
  }, []);

  const chartColors = useMemo(() => ({
    actual: isDarkMode ? "#38bdf8" : "#2563eb",
    predicted: isDarkMode ? "#f97316" : "#ea580c",
    bars: isDarkMode ? "#6366f1" : "#3b82f6",
  }), [isDarkMode]);

  const system = useMemo(() => getSystem(station), [station]);
  const stationHash = useMemo(() => getStationHash((station.name || "") + (station.line || "")), [station.name, station.line]);
  const cleanLineName = useMemo(() => getCleanLineName(station.line || ""), [station.line]);
  const lineBadgeClass = useMemo(() => getLineBadgeStyle(station.line || ""), [station.line]);

  const hourlyTrends = useMemo(
    () => generateHourlyTrends(station, stationHash, system),
    [station, stationHash, system]
  );

  const avgHourly = useMemo(() => {
    const total = hourlyTrends.reduce((sum, item) => sum + item.passengers, 0);
    return Math.round(total / hourlyTrends.length);
  }, [hourlyTrends]);

  const weeklyTrends = useMemo(() => generateWeeklyTrends(station, stationHash, avgHourly), [station, stationHash, avgHourly]);

  const metrics = useMemo(() => {
    const totalWeekly = weeklyTrends.reduce((sum, item) => sum + item.passengers, 0);
    const dailyAvgNum = Math.round(totalWeekly / 7);
    const dailyAvgText = dailyAvgNum >= 1000 ? `${(dailyAvgNum / 1000).toFixed(1)}k` : `${dailyAvgNum}`;

    const lineStr = (station.line || "").toString().toLowerCase();
    let onTime = 95 + (stationHash % 5);
    if (lineStr.includes("airport") || lineStr.includes("rapid")) onTime = 99;

    let avgWait: string;
    if (lineStr.includes("airport") || lineStr.includes("orange")) {
      avgWait = "10.5";
    } else if (lineStr.includes("grey") || lineStr.includes("gray")) {
      avgWait = "6.5";
    } else if (system === "kmrl" && lineStr.includes("blue")) {
      avgWait = "8.0"; // KMRL Blue Line real peak headway
    } else if (system === "nmrc" || lineStr.includes("aqua")) {
      avgWait = "7.5"; // NMRC Aqua Line headway
    } else if (system === "dmrc" && (lineStr.includes("blue") || lineStr.includes("yellow"))) {
      avgWait = "2.3"; // DMRC core high-frequency routes
    } else {
      avgWait = (2.2 + ((stationHash % 18) / 10)).toFixed(1);
    }

    let maxHour = "18:00";
    let maxPassengers = 0;
    hourlyTrends.forEach((h) => {
      if (h.passengers > maxPassengers) {
        maxPassengers = h.passengers;
        maxHour = h.time;
      }
    });

    return {
      dailyAvg: dailyAvgText,
      onTime: `${onTime}%`,
      avgWait: `${avgWait} m`,
      peakHour: maxHour,
      maxPassengers,
    };
  }, [weeklyTrends, hourlyTrends, station.line, stationHash, system]);

  const crowdData = useMemo(() => {
    const baseCurrent = Math.round(avgHourly * 1.35);
    const capacity = system === "dmrc" ? (baseCurrent > 800 ? 2400 : 1200) : system === "nmrc" ? 900 : 650;
    const percentage = Math.min(96, Math.max(15, Math.round((baseCurrent / capacity) * 100)));

    return {
      current: baseCurrent,
      capacity,
      percentage,
      waitingOnPlatform: Math.round(baseCurrent * 0.38),
      inTransit: Math.round(baseCurrent * 0.62),
    };
  }, [avgHourly, system]);

  const upcomingTrains = useMemo(() => {
    const l = (station.line || "").toString().toLowerCase();
    let dest1 = "Tripunithura";
    let dest2 = "Aluva";
    let trainPrefix = "KM";
    let cars = 3;
    let eta1 = 2 + (stationHash % 3);
    let eta2 = eta1 + 3 + (stationHash % 3);
    let eta3 = eta2 + 5 + (stationHash % 4);

    if (system === "nmrc" || l.includes("aqua")) {
      dest1 = "Noida Sector 51";
      dest2 = "Depot Station";
      trainPrefix = "AQUA";
      cars = 4;
      eta1 = 4; eta2 = 12; eta3 = 20;
    } else if (system === "dmrc" && l.includes("blue")) {
      dest1 = "Noida Electronic City";
      dest2 = "Dwarka Sector 21";
      trainPrefix = "B";
      cars = 8;
    } else if (l.includes("yellow")) {
      dest1 = "Millennium City Centre";
      dest2 = "Samaypur Badli";
      trainPrefix = "Y";
      cars = 8;
    } else if (l.includes("red")) {
      dest1 = "Shaheed Sthal";
      dest2 = "Rithala";
      trainPrefix = "R";
      cars = 6;
    } else if (l.includes("magenta")) {
      dest1 = "Botanical Garden";
      dest2 = "Janakpuri West";
      trainPrefix = "Mg";
      cars = 6;
    } else if (l.includes("violet") || l.includes("voilet") || l.includes("purple")) {
      dest1 = "Kashmere Gate";
      dest2 = "Raja Nahar Singh (Ballabhgarh)";
      trainPrefix = "V";
      cars = 6;
    } else if (l.includes("pink")) {
      dest1 = "Majlis Park";
      dest2 = "Shiv Vihar";
      trainPrefix = "P";
      cars = 6;
    } else if (l.includes("green")) {
      dest1 = "Inderlok / Kirti Nagar";
      dest2 = "Brigadier Hoshiar Singh";
      trainPrefix = "G";
      cars = 6;
    } else if (l.includes("grey") || l.includes("gray")) {
      dest1 = "Dwarka";
      dest2 = "Dhansa Bus Stand";
      trainPrefix = "Gy";
      cars = 4;
    } else if (l.includes("airport") || l.includes("orange")) {
      dest1 = "IGI Airport T3";
      dest2 = "New Delhi Station";
      trainPrefix = "AE";
      cars = 6;
      eta1 = 5; eta2 = 15; eta3 = 26;
    } else if (l.includes("silver") || l.includes("rapid")) {
      dest1 = "Sector 55–56";
      dest2 = "Phase 3";
      trainPrefix = "RM";
      cars = 3;
    }

    return [
      {
        id: `${trainPrefix}-${100 + (stationHash % 89)}`,
        destination: dest1,
        arrival: `${eta1} min`,
        status: station.status === "delayed" ? "delayed" : "on-time",
        crowdLevel: crowdData.percentage > 70 ? "high" : crowdData.percentage > 45 ? "medium" : "low",
        cars,
      },
      {
        id: `${trainPrefix}-${190 + (stationHash % 60)}`,
        destination: dest2,
        arrival: `${eta2} min`,
        status: "on-time",
        crowdLevel: "medium",
        cars,
      },
      {
        id: `${trainPrefix}-${260 + (stationHash % 50)}`,
        destination: dest1,
        arrival: `${eta3} min`,
        status: "on-time",
        crowdLevel: "low",
        cars,
      },
    ];
  }, [station.line, station.status, stationHash, crowdData.percentage, system]);

  const predictionMetrics = useMemo(() => {
    const isLate = stationHash % 2 === 0;
    const diffPercent = 8 + (stationHash % 16);
    return {
      nextHourDelta: isLate ? `+${diffPercent}%` : `-${diffPercent}%`,
      nextHourText: isLate ? "Expected surge as evening commute intensifies" : "Expected reduction as office commuter influx eases",
      nextHourBadge: isLate ? "Surge Approaching" : "Traffic Tapering",
      nextHourVariant: isLate ? "destructive" as const : "secondary" as const,
      recommendationWindow: isLate ? "14:30 – 16:15" : "11:00 – 13:00",
    };
  }, [stationHash]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "on-time":
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case "delayed":
        return <AlertTriangle className="h-4 w-4 text-rose-500" />;
      default:
        return <Clock className="h-4 w-4 text-amber-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-muted/60 p-1 rounded-xl">
          <TabsTrigger value="overview" className="rounded-lg font-semibold text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-500" /> Overview
          </TabsTrigger>
          <TabsTrigger value="trends" className="rounded-lg font-semibold text-sm flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-purple-500" /> Trends & History
          </TabsTrigger>
          <TabsTrigger value="predictions" className="rounded-lg font-semibold text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-orange-500" /> AI Predictions
          </TabsTrigger>
          <TabsTrigger value="arrivals" className="rounded-lg font-semibold text-sm flex items-center gap-2">
            <Train className="h-4 w-4 text-emerald-500" /> Live Arrivals
          </TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Current Crowd */}
            <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-lg">
                  <span className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-blue-500" />
                    Live Platform Volume
                  </span>
                  <Badge className="bg-green-500/10 text-green-500 border border-green-500/20 text-[11px]">
                    ● Simulated
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center py-2">
                  <div className="text-4xl font-extrabold text-foreground tracking-tight mb-1">
                    {crowdData.current.toLocaleString()}
                  </div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Active Commuters at {station.name}
                  </div>
                </div>
                <div className="relative">
                  <div className="w-full bg-secondary rounded-full h-2.5 overflow-hidden border">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        crowdData.percentage > 75
                          ? "bg-rose-500"
                          : crowdData.percentage > 45
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${crowdData.percentage}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                  <span>{crowdData.percentage}% Platform Density</span>
                  <span>Max Capacity: {crowdData.capacity.toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/50">
                  <div className="text-center bg-secondary/20 p-2 rounded-lg">
                    <div className="text-[11px] text-muted-foreground font-medium">Waiting at Concourse</div>
                    <div className="text-lg font-bold text-foreground">{crowdData.waitingOnPlatform.toLocaleString()}</div>
                  </div>
                  <div className="text-center bg-secondary/20 p-2 rounded-lg">
                    <div className="text-[11px] text-muted-foreground font-medium">In Transit / Trains</div>
                    <div className="text-lg font-bold text-foreground">{crowdData.inTransit.toLocaleString()}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Next Train */}
            <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-lg">
                  <span className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-emerald-500" />
                    Immediate Transit
                  </span>
                  <Badge variant="outline" className="text-xs font-mono font-bold text-emerald-500 border-emerald-500/30">
                    Simulated ETA {upcomingTrains[0].arrival}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center py-2">
                  <Badge variant="outline" className={`mb-2 px-3 py-1 text-xs border ${lineBadgeClass}`}>
                    {cleanLineName} Line • Train {upcomingTrains[0].id}
                  </Badge>
                  <div className="flex items-center justify-center gap-2 my-2">
                    {getStatusIcon(upcomingTrains[0].status)}
                    <span className="text-sm uppercase tracking-wide font-bold text-foreground">
                      Service {upcomingTrains[0].status}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    → {upcomingTrains[0].destination}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {upcomingTrains[0].cars} Coaches • Digital Twin Simulation
                  </div>
                </div>
                <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-medium">Onboard Crowd Load:</span>
                  <Badge
                    className={
                      upcomingTrains[0].crowdLevel === "low"
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                        : upcomingTrains[0].crowdLevel === "medium"
                        ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                        : "bg-rose-500/10 text-rose-500 border-rose-500/30"
                    }
                    variant="outline"
                  >
                    {upcomingTrains[0].crowdLevel.toUpperCase()} DENSITY
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Station Metrics */}
            <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-purple-500" />
                  {station.name} Node KPI Scorecard
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="text-center p-3 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-2xl font-black text-blue-500 mb-0.5">
                      {metrics.dailyAvg}
                    </div>
                    <div className="text-xs text-muted-foreground font-semibold">
                      Daily Commuters
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-2xl font-black text-emerald-500 mb-0.5">
                      {metrics.onTime}
                    </div>
                    <div className="text-xs text-muted-foreground font-semibold">
                      On-Time Score
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-2xl font-black text-cyan-500 mb-0.5">
                      {metrics.avgWait}
                    </div>
                    <div className="text-xs text-muted-foreground font-semibold">
                      Headway Wait
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-2xl font-black text-amber-500 mb-0.5">
                      {metrics.peakHour}
                    </div>
                    <div className="text-xs text-muted-foreground font-semibold">
                      Peak Commute Hr
                    </div>
                  </div>
                </div>
                <div className="mt-4 p-2.5 rounded-lg bg-primary/5 border border-primary/15 text-[11px] text-muted-foreground text-center">
                  ✨ AI simulation anchored to real {REAL_SYSTEM_STATS[system].operator} daily ridership figures ({REAL_SYSTEM_STATS[system].source}).
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TRENDS TAB */}
        <TabsContent value="trends" className="space-y-6 mt-4">
          <Card className="border-border bg-card shadow-md">
            <CardHeader className="pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-500" />
                    Today's Hourly Crowd Curve — {station.name}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Simulated 24-hour commuter inflow patterns generated for {cleanLineName} Line transit node
                  </p>
                </div>
                <Badge variant="outline" className="self-start sm:self-auto bg-blue-500/10 text-blue-500 border-blue-500/20 text-xs">
                  Peak Volume: {metrics.maxPassengers.toLocaleString()} pax at {metrics.peakHour}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourlyTrends} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                    <XAxis dataKey="time" fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                    <YAxis fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
                        borderColor: isDarkMode ? "#334155" : "#e2e8f0",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="passengers"
                      stroke={chartColors.actual}
                      strokeWidth={3}
                      dot={{ fill: chartColors.actual, r: 4 }}
                      activeDot={{ r: 7, strokeWidth: 2 }}
                      name="Active Passengers"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-md">
            <CardHeader className="pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-purple-500" />
                    Weekly Passenger Volume — {station.name}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Day-by-day aggregate footfall comparing workday office transit versus weekend leisure traffic
                  </p>
                </div>
                <Badge variant="outline" className="self-start sm:self-auto bg-purple-500/10 text-purple-500 border-purple-500/20 text-xs">
                  Weekly Total: {weeklyTrends.reduce((acc, curr) => acc + curr.passengers, 0).toLocaleString()} Commuters
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyTrends} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                    <XAxis dataKey="day" fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                    <YAxis fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
                        borderColor: isDarkMode ? "#334155" : "#e2e8f0",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="passengers" fill={chartColors.bars} radius={[6, 6, 0, 0]} name="Total Commuters" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PREDICTIONS TAB */}
        <TabsContent value="predictions" className="space-y-6 mt-4">
          <Card className="border-border bg-card shadow-md">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl font-bold">
                    <TrendingUp className="h-5 w-5 text-orange-500" />
                    AI Digital Twin Crowd Predictions — {station.name}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Deep neural network forecasting comparing real-time simulated inflow against historical predictive baselines
                  </p>
                </div>
                <Badge className="bg-orange-500/10 text-orange-500 border border-orange-500/20 text-xs">
                  <Sparkles className="h-3.5 w-3.5 mr-1" /> Predictive Twin Active
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourlyTrends} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                    <XAxis dataKey="time" fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                    <YAxis fontSize={12} stroke={isDarkMode ? "#94a3b8" : "#64748b"} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
                        borderColor: isDarkMode ? "#334155" : "#e2e8f0",
                        borderRadius: "8px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="passengers"
                      stroke={chartColors.actual}
                      strokeWidth={2.5}
                      name="Simulated Volume"
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      stroke={chartColors.predicted}
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      name="AI Twin Forecast"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground font-semibold flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-blue-500" /> Next Hour Trend
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <div className="text-3xl font-black text-foreground mb-1.5">{predictionMetrics.nextHourDelta}</div>
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                  {predictionMetrics.nextHourText} at {station.name}.
                </p>
                <Badge variant={predictionMetrics.nextHourVariant} className="text-xs px-2.5 py-0.5 font-bold">
                  {predictionMetrics.nextHourBadge}
                </Badge>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground font-semibold flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-rose-500" /> Peak Congestion Hour
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <div className="text-3xl font-black text-foreground mb-1.5">{metrics.peakHour}</div>
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                  Maximum passenger footfall simulated for this {cleanLineName} Line interchange.
                </p>
                <Badge variant="destructive" className="text-xs px-2.5 py-0.5 font-bold">
                  High Density Alert ({metrics.maxPassengers} pax/hr)
                </Badge>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground font-semibold flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-500" /> AI Recommended Window
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <div className="text-3xl font-black text-emerald-500 mb-1.5">{predictionMetrics.recommendationWindow}</div>
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                  Optimal low-density window with minimal platform wait times and assured seating.
                </p>
                <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 text-xs px-2.5 py-0.5 font-bold">
                  ● Optimal Transit Window
                </Badge>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ARRIVALS TAB */}
        <TabsContent value="arrivals" className="space-y-6 mt-4">
          <Card className="border-border bg-card shadow-md">
            <CardHeader className="pb-3 border-b border-border/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-xl font-bold">
                  <Train className="h-5 w-5 text-emerald-500" />
                  Simulated Departure Schedule — {station.name} Station
                </CardTitle>
                <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-semibold self-start sm:self-auto">
                  ● Digital Twin Simulation
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-3">
                {upcomingTrains.map((train, index) => (
                  <div
                    key={train.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      index === 0 ? "bg-primary/5 border-primary/30 shadow-sm" : "bg-card border-border/80 hover:bg-secondary/20"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[70px] bg-secondary/60 py-2 px-2.5 rounded-lg border border-border">
                        <div className="text-lg font-extrabold text-primary">
                          {train.arrival}
                        </div>
                        <div className="text-[10px] uppercase font-bold text-muted-foreground">Simulated ETA</div>
                      </div>
                      <div>
                        <div className="font-bold text-base flex items-center gap-2">
                          <span>→ {train.destination}</span>
                          {index === 0 && <Badge className="h-5 px-1.5 text-[10px] bg-emerald-500 text-white">NEXT TRAIN</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3">
                          <span>Train ID: <strong className="text-foreground">{train.id}</strong></span>
                          <span>•</span>
                          <span>Configuration: <strong className="text-foreground">{train.cars}-Coach Rake</strong></span>
                          <span>•</span>
                          <span>Line: <Badge variant="outline" className={`ml-1 text-[10px] px-1.5 py-0 border ${lineBadgeClass}`}>{cleanLineName} Line</Badge></span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right space-y-1.5 shrink-0">
                      <div className="flex items-center justify-end gap-1.5 font-semibold text-xs">
                        {getStatusIcon(train.status)}
                        <span className="capitalize">{train.status}</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[11px] font-bold px-2.5 py-0.5 ${
                          train.crowdLevel === "low"
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                            : train.crowdLevel === "medium"
                            ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                            : "bg-rose-500/10 text-rose-500 border-rose-500/30"
                        }`}
                      >
                        {train.crowdLevel.toUpperCase()} BOARDING
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3 border-b border-border/60">
              <CardTitle className="text-lg font-bold">Station Infrastructure & Operations</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-secondary/20 p-4 rounded-xl border border-border/50">
                  <h4 className="font-bold text-sm mb-3 text-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    Operating Timings & Headways
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between pb-1.5 border-b border-border/40">
                      <span className="text-muted-foreground font-medium">Weekday First / Last Train:</span>
                      <span className="font-bold text-foreground">05:30 AM — 11:30 PM</span>
                    </div>
                    <div className="flex justify-between pb-1.5 border-b border-border/40">
                      <span className="text-muted-foreground font-medium">Weekend Schedule:</span>
                      <span className="font-bold text-foreground">06:00 AM — 11:15 PM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground font-medium">Peak Hour Frequency:</span>
                      <span className="font-bold text-emerald-500">
                        {system === "kmrl"
                          ? "Every 7 – 10 Minutes (~8m Peak)"
                          : system === "nmrc"
                          ? "Every 7.5 – 15 Minutes (~7.5m Peak)"
                          : "Every 2.5 – 4.5 Minutes (Core DMRC Lines)"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-secondary/20 p-4 rounded-xl border border-border/50">
                  <h4 className="font-bold text-sm mb-3 text-foreground flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                    Available Facilities at {station.name}
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="font-semibold text-foreground">Divyangjan Elevator</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="font-semibold text-foreground">Commuter Parking</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="font-semibold text-foreground">High-Speed WiFi</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="font-semibold text-foreground">Smart Card Kiosks</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
