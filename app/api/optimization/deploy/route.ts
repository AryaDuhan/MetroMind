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

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const city = url.searchParams.get('city') || 'kochi';
        
        // 1. Fetch Fleet Plan from DB
        const result = await query(`
            SELECT train_id as id, current_station as "currentStation", next_station as "nextStation", status, bay_id 
            FROM fleet_plan 
            WHERE generated_at = (SELECT MAX(generated_at) FROM fleet_plan)
        `);

        if (result.rows.length > 0) {
            const plan = result.rows.map((row: any) => ({
                id: row.id,
                currentStation: row.currentStation,
                nextStation: row.nextStation,
                progress: 0,
                status: row.status,
                health: 100,
                occupancy: 0,
                bay_id: row.bay_id
            }));
            return NextResponse.json(plan);
        }

        // 2. Simulated Plan based on real fleet size
        const jsonPath = path.join(process.cwd(), 'scripts/kpi_metrics.json');
        let totalTrains = 25; // Default KMRL
        if (fs.existsSync(jsonPath)) {
            const fileContents = fs.readFileSync(jsonPath, 'utf8');
            const metrics = JSON.parse(fileContents);
            totalTrains = metrics[city]?.totalTrains || 25;
        }

        // Limit the simulation size so it doesn't overload the UI if it's Delhi (342 trains)
        // We'll simulate a random active slice or the whole fleet if small
        const numToSimulate = Math.min(totalTrains, 12); // Simulate up to 12 trains actively on screen
        const prefix = city === 'delhi' ? 'DMRC' : 'KMRL';
        
        const demoPlan = [];
        for (let i = 1; i <= numToSimulate; i++) {
            demoPlan.push({
                id: `${prefix}-${String(i).padStart(3, '0')}`,
                currentStation: 'Simulated Location',
                nextStation: 'Simulated Next',
                status: Math.random() > 0.8 ? 'Maintenance' : 'Service',
                health: Math.round(70 + Math.random() * 25),
                occupancy: Math.round(Math.random() * 100),
                progress: Math.round(Math.random() * 100),
                bay_id: (i % 5) + 1
            });
        }
        
        return NextResponse.json(demoPlan);
    } catch (error) {
        console.error('Error generating fleet plan:', error);
        return NextResponse.json([]);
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
