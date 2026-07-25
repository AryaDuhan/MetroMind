"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bell, Search, User, MapPin, Database, Cpu, ChevronDown } from "lucide-react";
import Profile01 from "./profile-01";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useCity, CITY_PROFILES, CityId } from "@/context/city-context";
import { Badge } from "@/components/ui/badge";

export default function TopNav() {
  const { currentCity, cityProfile, setCity } = useCity();

  return (
    <nav className="px-6 flex items-center justify-between bg-background border-b border-border h-full gap-4">
      {/* Search Bar */}
      <div className="flex-1 max-w-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={`Search ${cityProfile.shortName} fleet operations...`}
            className="pl-10 bg-muted/50 border-muted-foreground/20 focus:border-primary text-xs sm:text-sm"
          />
        </div>
      </div>

      {/* Center: City Switcher (Delhi DMRC vs Kochi KMRL) */}
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger className="focus:outline-none">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-accent/50 transition-all cursor-pointer shadow-sm">
              <div className={`p-1.5 rounded-md ${currentCity === 'delhi' ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                <MapPin className="h-4 w-4" />
              </div>
              <div className="text-left hidden md:block">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold leading-none">{cityProfile.name}</span>
                  <Badge variant={currentCity === 'delhi' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 h-4">
                    {currentCity === 'delhi' ? 'DMRC' : 'KMRL'}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                  {currentCity === 'delhi' ? (
                    <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                      <Database className="h-3 w-3" /> Real Telemetry ({cityProfile.stations} stations)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <Cpu className="h-3 w-3" /> AI Predictive Twin ({cityProfile.stations} stations)
                    </span>
                  )}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-1" />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" className="w-80 p-2 bg-card border-border shadow-xl rounded-xl">
            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Select Active Metro Network
            </div>
            
            {/* Delhi Metro Option */}
            <div 
              onClick={() => setCity('delhi')}
              className={`p-3 rounded-lg cursor-pointer transition-all border mb-1.5 ${
                currentCity === 'delhi' 
                  ? 'bg-rose-500/10 border-rose-500/30' 
                  : 'hover:bg-muted border-transparent'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="font-semibold text-sm">Delhi Metro (DMRC)</span>
                </div>
                <Badge className="bg-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/30 border-0 text-[10px]">
                  Real Data
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Real KPD telemetry logs, 12 lines, 288 stations. Direct empirical maintenance analysis.
              </p>
            </div>

            {/* Kochi Metro Option */}
            <div 
              onClick={() => setCity('kochi')}
              className={`p-3 rounded-lg cursor-pointer transition-all border ${
                currentCity === 'kochi' 
                  ? 'bg-emerald-500/10 border-emerald-500/30' 
                  : 'hover:bg-muted border-transparent'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-sm">Kochi Metro (KMRL)</span>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/30 border-0 text-[10px]">
                  Predictive Twin
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Domain-adapted AI modeling calibrated from DMRC parameters. 1 line, 25 stations.
              </p>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        <ThemeToggle />

        <button
          type="button"
          className="p-2 hover:bg-muted rounded-full transition-colors relative"
        >
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full"></span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className="focus:outline-none">
            <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-border hover:ring-primary transition-all">
              <AvatarImage src="https://ferf1mheo22r9ira.public.blob.vercel-storage.com/avatar-01-n0x8HFv8EUetf9z6ht0wScJKoTHqf8.png" />
              <AvatarFallback>
                <User className="h-4 w-4" />
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-80 bg-card border-border rounded-lg shadow-lg backdrop-blur-none"
          >
            <Profile01 avatar="https://ferf1mheo22r9ira.public.blob.vercel-storage.com/avatar-01-n0x8HFv8EUetf9z6ht0wScJKoTHqf8.png" />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
