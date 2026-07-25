import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import fs from 'fs';
import path from 'path';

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
            console.log("Seeding maintenance_work_orders from historical Excel parser...");
            const jsonPath = path.join(process.cwd(), 'scripts/maximo_seed.json');
            let seedData: any[] = [];
            if (fs.existsSync(jsonPath)) {
                const fileContents = fs.readFileSync(jsonPath, 'utf8');
                seedData = JSON.parse(fileContents);
            }
            
            for (const item of seedData) {
                await query(
                    `INSERT INTO maintenance_work_orders (work_order_id, train_id, description, status, priority, scheduled_date)
                     VALUES ($1, $2, $3, $4, $5, $6)
                     ON CONFLICT (work_order_id) DO NOTHING`,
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

