"use client";

import { useEffect } from "react";
import { toast } from "sonner";

export function AlertListener() {
    useEffect(() => {
        // @ts-ignore
        const eventSource = new EventSource("http://localhost:8000/api/v1/stream/trains");

        eventSource.onopen = () => {
            console.log("Alert Listener Connected");
        };

        eventSource.addEventListener("alert", (event: any) => {
            try {
                const alert = JSON.parse(event.data);
                // alert structure: { id, train_id, component, severity, message, timestamp }

                if (alert.severity === "critical") {
                    toast.error(alert.message, {
                        description: `Component: ${alert.component} | Train: ${alert.train_id}`,
                        duration: 10000, // 10 seconds for critical
                    });
                } else {
                    toast.warning(alert.message, {
                        description: `Component: ${alert.component} | Train: ${alert.train_id}`,
                    });
                }
            } catch (error) {
                console.error("Error parsing alert:", error);
            }
        });

        eventSource.onerror = (error) => {
            // console.error("Alert Listener Error:", error);
            // Don't close, let it reconnect
        };

        return () => {
            eventSource.close();
        };
    }, []);

    return null; // Headless component
}
