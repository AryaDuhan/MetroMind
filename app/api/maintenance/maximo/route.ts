import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
    try {
        // 1. Fetch from DB
        const result = await query(`
            SELECT 
                work_order_id, 
                train_id, 
                description, 
                status, 
                priority as severity, 
                TO_CHAR(scheduled_date, 'YYYY-MM-DD') as due_date 
            FROM maintenance_work_orders
        `);

        let workOrders = result.rows;

        // 2. Seed if empty (Migration logic)
        if (workOrders.length === 0) {
            console.log("Seeding maintenance_work_orders...");
            const seedData = [
                { work_order_id: "WO-2025-1001", train_id: "KM-001", description: "Brake Pad Replacement", status: "OPEN", priority: "CRITICAL", scheduled_date: "2025-12-06" },
                { work_order_id: "WO-2025-1002", train_id: "KM-001", description: "Interior Lighting Check", status: "CLOSED", priority: "ROUTINE", scheduled_date: "2025-12-01" },
                { work_order_id: "WO-2025-1003", train_id: "KM-003", description: "HVAC Filter Cleaning", status: "OPEN", priority: "ROUTINE", scheduled_date: "2025-12-10" },
                { work_order_id: "WO-2025-1004", train_id: "KM-005", description: "Door Sensor Calibration", status: "OPEN", priority: "CRITICAL", scheduled_date: "2025-12-05" },
                { work_order_id: "WO-2025-1005", train_id: "KM-007", description: "Wheel Profile Turning", status: "CLOSED", priority: "CRITICAL", scheduled_date: "2025-11-28" },
                { work_order_id: "WO-2025-1006", train_id: "KM-012", description: "Pantograph Inspection", status: "OPEN", priority: "CRITICAL", scheduled_date: "2025-12-05" }
            ];

            for (const item of seedData) {
                await query(
                    `INSERT INTO maintenance_work_orders (work_order_id, train_id, description, status, priority, scheduled_date)
                     VALUES ($1, $2, $3, $4, $5, $6)`,
                    [item.work_order_id, item.train_id, item.description, item.status, item.priority, item.scheduled_date]
                );
            }
            // Return the seed data immediately for this request
            workOrders = seedData.map(d => ({ ...d, severity: d.priority, due_date: d.scheduled_date }));
        }

        // Group by Train ID
        const groupedOrders: Record<string, any[]> = {};

        workOrders.forEach((wo: any) => {
            if (!groupedOrders[wo.train_id]) {
                groupedOrders[wo.train_id] = [];
            }
            groupedOrders[wo.train_id].push(wo);
        });

        return NextResponse.json(groupedOrders);
    } catch (error) {
        console.error('Error reading/seeding Maximo DB:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

