"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type CityId = "delhi" | "kochi";

export interface CityProfile {
    id: CityId;
    name: string;
    shortName: string;
    system: string;
    lines: number;
    stations: number;
    fleetSize: number;
    dataProvenance: string;
    description: string;
    primaryColor: string;
    secondaryColor: string;
    coordinates: [number, number]; // [lat, lng]
}

export const CITY_PROFILES: Record<CityId, CityProfile> = {
    delhi: {
        id: "delhi",
        name: "Delhi Metro Rail Corporation (DMRC)",
        shortName: "Delhi NCR",
        system: "DMRC",
        lines: 12,
        stations: 288,
        fleetSize: 342,
        dataProvenance: "Verified Real DMRC Telemetry & Daily KPD Operational Logs (R2 Dataset)",
        description: "India's largest rapid transit network spanning Delhi NCR. Utilizes verified operational kilometers per day (KPD) logs from Cloudflare R2 for empirical component failure modeling and real passenger volume analytics.",
        primaryColor: "indigo",
        secondaryColor: "rose",
        coordinates: [28.6139, 77.2090]
    },
    kochi: {
        id: "kochi",
        name: "Kochi Metro Rail Limited (KMRL)",
        shortName: "Kochi",
        system: "KMRL",
        lines: 1,
        stations: 25,
        fleetSize: 25,
        dataProvenance: "Domain-Adapted AI Predictive Twin (Transfer Learning from DMRC Baselines)",
        description: "Rapidly expanding waterfront metro transit network. Employs transfer learning and AI simulation models calibrated against DMRC reference parameters to deliver zero-telemetry predictive maintenance and optimization.",
        primaryColor: "emerald",
        secondaryColor: "cyan",
        coordinates: [10.0261, 76.3125]
    }
};

interface CityContextType {
    currentCity: CityId;
    cityProfile: CityProfile;
    setCity: (city: CityId) => void;
    toggleCity: () => void;
}

const CityContext = createContext<CityContextType | undefined>(undefined);

export function CityProvider({ children }: { children: ReactNode }) {
    const [currentCity, setCurrentCity] = useState<CityId>("delhi");

    useEffect(() => {
        const savedCity = localStorage.getItem("metromind_active_city") as CityId;
        if (savedCity && (savedCity === "delhi" || savedCity === "kochi")) {
            setCurrentCity(savedCity);
        }
    }, []);

    const setCity = (city: CityId) => {
        setCurrentCity(city);
        localStorage.setItem("metromind_active_city", city);
    };

    const toggleCity = () => {
        const newCity = currentCity === "delhi" ? "kochi" : "delhi";
        setCity(newCity);
    };

    return (
        <CityContext.Provider value={{
            currentCity,
            cityProfile: CITY_PROFILES[currentCity],
            setCity,
            toggleCity
        }}>
            {children}
        </CityContext.Provider>
    );
}

export function useCity(): CityContextType {
    const context = useContext(CityContext);
    if (!context) {
        throw new Error("useCity must be used within a CityProvider");
    }
    return context;
}
