"use client";

import React, { useEffect, useState } from "react";
import { Cloud, CloudRain, Sun, Wind, Droplets, AlertTriangle, Thermometer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface WeatherData {
    temp: number;
    humidity: number;
    wind: number;
    condition: string;
    impact: string;
    impactLevel: "low" | "medium" | "high";
    isRaining: boolean;
}

export function WeatherWidget({ className }: { className?: string }) {
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchWeather = async () => {
            try {
                const res = await fetch('/api/weather');
                if (res.ok) {
                    const data = await res.json();
                    setWeather(data);
                }
            } catch (error) {
                console.error("Failed to load weather", error);
            } finally {
                setLoading(false);
            }
        };

        fetchWeather();
        // Refresh every 15 mins
        const interval = setInterval(fetchWeather, 15 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <Card className={cn("w-full animate-pulse", className)}>
                <CardContent className="p-4 flex items-center gap-4">
                    <div className="h-10 w-10 bg-muted rounded-full" />
                    <div className="space-y-2 flex-1">
                        <div className="h-4 w-24 bg-muted rounded" />
                        <div className="h-3 w-32 bg-muted rounded" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!weather) return null;

    return (
        <Card className={cn("w-full overflow-hidden border-l-4", className,
            weather.impactLevel === "high" ? "border-l-red-500" :
                weather.impactLevel === "medium" ? "border-l-yellow-500" : "border-l-green-500"
        )}>
            <CardContent className="p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={cn("p-2 rounded-full",
                            weather.isRaining ? "bg-blue-100 text-blue-600" : "bg-orange-100 text-orange-600"
                        )}>
                            {weather.isRaining ? <CloudRain className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                        </div>
                        <div>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-lg font-bold">{weather.temp}°C</h3>
                                <span className="text-sm text-muted-foreground">{weather.condition}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                                <span className="flex items-center gap-1">
                                    <Droplets className="h-3 w-3" /> {weather.humidity}%
                                </span>
                                <span className="flex items-center gap-1">
                                    <Wind className="h-3 w-3" /> {weather.wind} km/h
                                </span>
                            </div>
                        </div>
                    </div>

                    {weather.impactLevel !== "low" && (
                        <div className={cn("px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5",
                            weather.impactLevel === "high" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"
                        )}>
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {weather.impact}
                        </div>
                    )}

                    {weather.impactLevel === "low" && (
                        <div className="px-3 py-1.5 rounded text-xs font-medium bg-green-100 text-green-700 flex items-center gap-1.5">
                            <Thermometer className="h-3.5 w-3.5" />
                            Optimal Ops
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
