"use client";

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useCity } from '@/context/city-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Layers, Sparkles, Clock, Layers3, Activity, Eye, MapPin, Loader2 } from 'lucide-react';

// Dynamic import to prevent SSR — deck.gl and maplibre-gl use window/WebGL
const DeckAccessibilityViewport = dynamic(
  () => import('./deck-accessibility-viewport'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[560px] bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 text-cyan-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-400">Initializing WebGL / deck.gl 3D Engine...</p>
          <p className="text-xs text-slate-600 mt-1">Loading H3 hexagonal grid, station nodes, metro routes</p>
        </div>
      </div>
    ),
  }
);

// Color legend matching exact article ramp
const COLOR_LEGEND = [
  { color: '#42f5da', label: '< 5 mins', desc: 'Very High Access' },
  { color: '#7DDA58', label: '5 – 10 mins', desc: 'High Access' },
  { color: '#DECE58', label: '10 – 20 mins', desc: 'Moderate' },
  { color: '#DE8758', label: '20 – 40 mins', desc: 'Low Access' },
  { color: '#DE5858', label: '> 40 mins', desc: 'Very Low' },
];

interface Accessibility3DMapProps {
  onStationSelect?: (name: string, line: string, lat?: number, lng?: number) => void;
}

export default function Accessibility3DMap({ onStationSelect }: Accessibility3DMapProps = {}) {
  const { currentCity, cityProfile } = useCity();
  const [showHexagons, setShowHexagons] = useState(true);
  const [showLines, setShowLines] = useState(true);
  const [showStations, setShowStations] = useState(true);

  return (
    <Card className="border-border bg-card shadow-2xl overflow-hidden rounded-2xl">
      {/* Header */}
      <CardHeader className="border-b border-border bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 text-white p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Badge className={currentCity === 'delhi' ? 'bg-rose-500 text-white border-0' : 'bg-emerald-500 text-white border-0'}>
                <Sparkles className="h-3 w-3 mr-1" />
                deck.gl + H3 + MapLibre
              </Badge>
              <Badge variant="outline" className="text-slate-300 border-slate-600 text-[10px]">
                Methodology: OSMnx → Pandana → H3 Spatial Index → Pydeck 3D
              </Badge>
            </div>
            <CardTitle className="text-xl font-bold flex items-center gap-2 text-white">
              <Layers3 className="h-5 w-5 text-cyan-400" />
              {cityProfile.shortName} 3D Metro Accessibility Heatmap
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs mt-1">
              {currentCity === 'delhi'
                ? 'H3 hexagonal cells across Delhi NCR color-coded by travel time (minutes) to nearest DMRC station. Average speed: 20 km/hr (TomTom).'
                : 'H3 hexagonal cells across Kochi color-coded by travel time (minutes) to nearest KMRL station. Domain-adapted from DMRC baselines.'}
            </CardDescription>
          </div>

          {/* Layer Toggle Controls */}
          <div className="flex items-center gap-1.5 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700">
            <Button
              variant={showHexagons ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-8 px-2.5"
              onClick={() => setShowHexagons(!showHexagons)}
            >
              <Layers className="h-3.5 w-3.5 mr-1 text-cyan-400" /> H3 Heatmap
            </Button>
            <Button
              variant={showLines ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-8 px-2.5"
              onClick={() => setShowLines(!showLines)}
            >
              <Activity className="h-3.5 w-3.5 mr-1 text-amber-400" /> Metro Lines
            </Button>
            <Button
              variant={showStations ? 'secondary' : 'ghost'}
              size="sm"
              className="text-xs h-8 px-2.5"
              onClick={() => setShowStations(!showStations)}
            >
              <MapPin className="h-3.5 w-3.5 mr-1 text-rose-400" /> Stations
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* 3D Map Viewport */}
      <CardContent className="p-0 relative">
        <DeckAccessibilityViewport
          city={currentCity}
          showHexagons={showHexagons}
          showLines={showLines}
          showStations={showStations}
          onSelectStation={(st: any) => {
            if (onStationSelect) {
              onStationSelect(st.name, st.line, st.lat, st.lng);
            }
          }}
        />

        {/* Floating Color Legend (matches article's colormap) */}
        <div className="absolute top-4 right-4 bg-slate-900/90 backdrop-blur-md p-3.5 rounded-xl border border-slate-700 text-white z-10 w-52 shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-2.5">
            <Clock className="h-3.5 w-3.5 text-cyan-400" /> Travel Time (Minutes)
          </div>
          <div className="space-y-1.5">
            {COLOR_LEGEND.map((item) => (
              <div key={item.color} className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-5 rounded-sm border border-black/30" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-300">{item.label}</span>
                </div>
                <span className="text-slate-500 text-[10px]">{item.desc}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-700 mt-2.5 pt-2 text-[10px] text-slate-500">
            Station markers: <span className="text-rose-400 font-semibold">●</span> DMRC/KMRL nodes
          </div>
        </div>

        {/* Floating Info Badge */}
        <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-md px-4 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-200 z-10 flex flex-col md:flex-row md:items-center gap-2 shadow-xl">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-cyan-400 shrink-0" />
            <span>
              Drag to pan • Scroll to zoom • Right-drag tilt • <span className="text-cyan-400 font-medium">Hover hexagons</span> for time
            </span>
          </div>
          <div className="hidden md:block text-slate-600">|</div>
          <div className="text-rose-400 font-bold flex items-center gap-1.5 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
            <span>● Click ANY Station node to view live Overview, Trends & Arrivals below!</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
