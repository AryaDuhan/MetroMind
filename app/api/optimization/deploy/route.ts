import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

// Define Zod Schema for Fleet Plan
const TrainSchema = z.object({
    id: z.string(),
    currentStation: z.string(),
    nextStation: z.string(),
    progress: z.number(),
    status: z.string(),
    health: z.number(),
    occupancy: z.number(),
    speed: z.number().optional(),
});

const FleetPlanSchema = z.array(TrainSchema);

export async function GET() {
    try {
        // 1. Fetch Fleet Plan from DB


        // 2. Fallback to DB for Fleet Plan
        const result = await query(`
            SELECT train_id as id, current_station as "currentStation", next_station as "nextStation", status, bay_id 
            FROM fleet_plan 
            WHERE generated_at = (SELECT MAX(generated_at) FROM fleet_plan)
        `);

        if (result.rows.length === 0) {
            return NextResponse.json([]);
        }

        // Map DB columns to expected API format
        const plan = result.rows.map((row: any) => ({
            id: row.id,
            currentStation: row.currentStation,
            nextStation: row.nextStation,
            progress: 0, // Default for static plan
            status: row.status,
            health: 100, // Default
            occupancy: 0, // Default
            bay_id: row.bay_id
        }));

        return NextResponse.json(plan);

    } catch (error) {
        console.error('Error reading deployment plan:', error);
        return NextResponse.json(
            { error: 'Failed to fetch deployment plan' },
            { status: 500 }
        );
    }
}

export async function POST() {
    try {
        const scriptPath = path.join(process.cwd(), 'models/Dataset-synthesis/script/FleetOptimizer.py');

        // Execute the Python script
        await execAsync(`python "${scriptPath}"`);

        // Read the newly generated results
        const jsonPath = path.join(process.cwd(), 'models/Dataset-synthesis/predictions/optimization_results.json');
        const fileContents = fs.readFileSync(jsonPath, 'utf8');
        const data = JSON.parse(fileContents);

        return NextResponse.json({ message: 'Optimization completed successfully', data });
    } catch (error) {
        console.error('Error running optimization:', error);
        return NextResponse.json({ error: 'Failed to run optimization', details: String(error) }, { status: 500 });
    }
}
