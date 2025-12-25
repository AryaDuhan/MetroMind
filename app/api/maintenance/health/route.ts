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

export async function GET() {
    try {
        // Query DB
        const result = await query('SELECT * FROM train_health');

        if (result.rows.length === 0) {
            return NextResponse.json({});
        }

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
    } catch (error) {
        console.error('Error reading health matrix:', error);
        return NextResponse.json(
            { error: 'Failed to fetch health data' },
            { status: 500 }
        );
    }
}
