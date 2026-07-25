import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { z } from 'zod';

// Define Zod Schema for Health Matrix
const ComponentHealthSchema = z.object({
    brakes: z.number(),
    doors: z.number(),
    hvac: z.number(),
    motor: z.number(),
    suspension: z.number(),
    signaling: z.number(),
});

const TrainStatusSchema = z.object({
    overall: z.number(),
    components: ComponentHealthSchema,
});

const HealthMatrixItemSchema = z.object({
    train_id: z.string(),
    current_status: TrainStatusSchema,
});

// The file is a dictionary where keys are train IDs
const HealthMatrixSchema = z.record(HealthMatrixItemSchema);

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const city = url.searchParams.get('city') || 'kochi';

        // Query DB
        const result = await query('SELECT * FROM train_health');

        if (result.rows.length > 0) {
            // Transform DB rows to Map format expected by frontend
            const healthMatrix: Record<string, any> = {};
            result.rows.forEach((row: any) => {
                healthMatrix[row.train_id] = {
                    train_id: row.train_id,
                    current_status: {
                        overall: row.overall_health,
                        components: row.components // JSONB is auto-parsed
                    }
                };
            });

            // Validate with Zod
            const validationResult = HealthMatrixSchema.safeParse(healthMatrix);

            if (!validationResult.success) {
                console.error('Health Data Validation Failed:', validationResult.error);
                // Return raw data as fallback but log error
                return NextResponse.json(healthMatrix);
            }

            return NextResponse.json(validationResult.data);
        }

        // DB is empty, use simulated health matrix based on static fleet size
        const fs = require('fs');
        const path = require('path');
        const jsonPath = path.join(process.cwd(), 'scripts/kpi_metrics.json');
        let totalTrains = 25; // Default KMRL
        if (fs.existsSync(jsonPath)) {
            const fileContents = fs.readFileSync(jsonPath, 'utf8');
            const metrics = JSON.parse(fileContents);
            totalTrains = metrics[city]?.totalTrains || 25;
        }

        const numToSimulate = Math.min(totalTrains, 12); 
        const demoHealthMatrix: Record<string, any> = {};
        
        const prefix = city === 'delhi' ? 'DMRC' : 'KMRL';

        for (let i = 1; i <= numToSimulate; i++) {
            const tId = `${prefix}-${String(i).padStart(3, '0')}`;
            const brakes = Math.round(50 + Math.random() * 50);
            const doors = Math.round(50 + Math.random() * 50);
            const hvac = Math.round(50 + Math.random() * 50);
            const motor = Math.round(50 + Math.random() * 50);
            const suspension = Math.round(50 + Math.random() * 50);
            const signaling = Math.round(50 + Math.random() * 50);
            
            const overall = Math.round((brakes + doors + hvac + motor + suspension + signaling) / 6);

            demoHealthMatrix[tId] = { 
                train_id: tId, 
                current_status: { 
                    overall: overall, 
                    components: { brakes, doors, hvac, motor, suspension, signaling } 
                } 
            };
        }

        return NextResponse.json(demoHealthMatrix);
    } catch (error) {
        console.warn('DB not connected and generation failed:', (error as Error).message);
        return NextResponse.json({});
    }
}
