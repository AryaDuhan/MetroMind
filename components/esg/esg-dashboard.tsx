"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Leaf,
    Zap,
    TrendingUp,
    TrendingDown,
    Wind,
    Droplets,
    Calendar,
    Download,
    AlertTriangle,
    RefreshCw
} from "lucide-react";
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
    AreaChart,
    Area
} from "recharts";
import { toast } from "sonner";

export default function EsgDashboard() {
    const [timeRange, setTimeRange] = useState("today");
    const [loading, setLoading] = useState(false);
    const [metrics, setMetrics] = useState<any>(null);

    useEffect(() => {
        fetchMetrics();
    }, []);

    const fetchMetrics = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/esg/metrics');
            if (response.ok) {
                const data = await response.json();
                setMetrics(data);
            } else {
                toast.error("Failed to load ESG metrics");
            }
        } catch (error) {
            console.error("Error fetching metrics:", error);
            toast.error("Error loading dashboard");
        } finally {
            setLoading(false);
        }
    };

    const refreshData = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/esg/metrics', { method: 'POST' });
            if (response.ok) {
                toast.success("Recalculating metrics...");
                // Wait a bit for file write then fetch
                setTimeout(fetchMetrics, 1000);
            }
        } catch (error) {
            toast.error("Failed to refresh data");
            setLoading(false);
        }
    };

    if (!metrics) {
        return (
            <div className="flex items-center justify-center h-[500px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const { kpi, charts } = metrics;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">ESG Accountability</h1>
                    <p className="text-muted-foreground mt-1">
                        Environmental Impact & Sustainability Metrics (Real-time)
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={refreshData} disabled={loading}>
                        <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Refresh Data
                    </Button>

                    <div className="bg-card border rounded-md flex items-center p-1">
                        <Button
                            variant={timeRange === "today" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setTimeRange("today")}
                        >
                            Today
                        </Button>
                        <Button
                            variant={timeRange === "week" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setTimeRange("week")}
                        >
                            Week
                        </Button>
                        <Button
                            variant={timeRange === "month" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setTimeRange("month")}
                        >
                            Month
                        </Button>
                    </div>

                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export Report
                    </Button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/30 dark:to-emerald-900/10 border-green-200 dark:border-green-800">
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-green-700 dark:text-green-400">Carbon Avoided</p>
                                <h3 className="text-2xl font-bold text-green-900 dark:text-green-100 mt-2">{kpi.carbon_avoided_tons} tons</h3>
                                <div className="flex items-center mt-1 text-xs text-green-600 dark:text-green-500">
                                    <TrendingUp className="h-3 w-3 mr-1" />
                                    <span>vs Private Transport</span>
                                </div>
                            </div>
                            <div className="p-2 bg-green-200 dark:bg-green-900/50 rounded-lg">
                                <Leaf className="h-5 w-5 text-green-700 dark:text-green-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Energy Efficiency</p>
                                <h3 className="text-2xl font-bold mt-2">{kpi.energy_efficiency} <span className="text-sm font-normal text-muted-foreground">kWh/100pkm</span></h3>
                                <div className="flex items-center mt-1 text-xs text-emerald-500">
                                    <TrendingDown className="h-3 w-3 mr-1" />
                                    <span>Optimal Range</span>
                                </div>
                            </div>
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                                <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Regenerated Energy</p>
                                <h3 className="text-2xl font-bold mt-2">{kpi.regenerated_mwh} MWh</h3>
                                <div className="flex items-center mt-1 text-xs text-muted-foreground">
                                    <span>~30% Recovery Rate</span>
                                </div>
                            </div>
                            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                                <TrendingUp className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Green Fleet Score</p>
                                <h3 className="text-2xl font-bold mt-2">{kpi.green_score}/100</h3>
                                <div className="flex items-center mt-1 text-xs text-emerald-500">
                                    <span>Excellent</span>
                                </div>
                            </div>
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                                <Leaf className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Main Charts Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Energy Consumption Chart */}
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Energy Consumption vs. Regeneration (Last 7 Days)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={charts.energy_trend}>
                                    <defs>
                                        <linearGradient id="colorConsumption" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorRegen" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="consumption"
                                        stroke="#3b82f6"
                                        fillOpacity={1}
                                        fill="url(#colorConsumption)"
                                        name="Consumption (kWh)"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="regeneration"
                                        stroke="#10b981"
                                        fillOpacity={1}
                                        fill="url(#colorRegen)"
                                        name="Regeneration (kWh)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Carbon Savings Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle>Carbon Savings (Tons)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={charts.carbon_savings}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="savings" fill="#10b981" radius={[4, 4, 0, 0]} name="Actual Savings" />
                                    <Bar dataKey="target" fill="#e5e7eb" radius={[4, 4, 0, 0]} name="Target" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Insights & Alerts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Zap className="h-5 w-5 text-yellow-500" />
                            Energy Optimization Opportunities
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/10 rounded-lg border border-yellow-100 dark:border-yellow-900/30">
                                <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-medium text-yellow-900 dark:text-yellow-400">Peak Load Warning</h4>
                                    <p className="text-xs text-yellow-700 dark:text-yellow-500 mt-1">
                                        Predicted energy spike at 18:00 due to simultaneous departures. Recommend staggering schedule by 2 mins.
                                    </p>
                                    <Button size="sm" variant="outline" className="mt-2 h-7 text-xs border-yellow-200 hover:bg-yellow-100 text-yellow-800">
                                        Apply Staggered Schedule
                                    </Button>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-900/30">
                                <Wind className="h-5 w-5 text-blue-600 dark:text-blue-500 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-medium text-blue-900 dark:text-blue-400">HVAC Efficiency</h4>
                                    <p className="text-xs text-blue-700 dark:text-blue-500 mt-1">
                                        Ambient temperature is 22°C. Can reduce HVAC load by 15% across fleet without impacting passenger comfort.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Leaf className="h-5 w-5 text-green-500" />
                            Sustainability Milestones
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6 relative pl-4 border-l-2 border-muted">
                            <div className="relative">
                                <div className="absolute -left-[21px] top-1 h-3 w-3 rounded-full bg-green-500 border-2 border-background" />
                                <p className="text-xs text-muted-foreground">Today</p>
                                <h4 className="text-sm font-medium">Daily Carbon Target Met</h4>
                                <p className="text-xs text-muted-foreground mt-0.5">Saved 45 tons of CO2 equivalent.</p>
                            </div>

                            <div className="relative">
                                <div className="absolute -left-[21px] top-1 h-3 w-3 rounded-full bg-muted border-2 border-background" />
                                <p className="text-xs text-muted-foreground">Dec 15, 2025</p>
                                <h4 className="text-sm font-medium">Solar Depot Integration</h4>
                                <p className="text-xs text-muted-foreground mt-0.5">Scheduled commissioning of rooftop solar panels.</p>
                            </div>

                            <div className="relative">
                                <div className="absolute -left-[21px] top-1 h-3 w-3 rounded-full bg-muted border-2 border-background" />
                                <p className="text-xs text-muted-foreground">Jan 01, 2026</p>
                                <h4 className="text-sm font-medium">Zero-Waste Certification</h4>
                                <p className="text-xs text-muted-foreground mt-0.5">Audit for depot waste management compliance.</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
