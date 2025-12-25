"use client";

import dynamic from 'next/dynamic';

const EsgDashboard = dynamic(() => import("@/components/esg/esg-dashboard"), {
    loading: () => <div className="h-screen w-full animate-pulse bg-muted/20" />,
    ssr: false
});

export default function EsgPage() {
    return (
        <div className="p-6 min-h-screen bg-background text-foreground">
            <EsgDashboard />
        </div>
    );
}
