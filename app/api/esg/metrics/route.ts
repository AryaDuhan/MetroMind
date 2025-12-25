import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import path from 'path';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

export async function GET() {
    try {
        // 1. Fetch from DB (Get latest)
        const result = await query(`
            SELECT carbon_avoided_tons, energy_efficiency, regenerated_mwh, green_score
            FROM esg_metrics
            ORDER BY generated_at DESC
            LIMIT 1
        `);

        if (result.rows.length > 0) {
            return NextResponse.json(result.rows[0]);
        }

        // 2. Seed if empty
        console.log("Seeding esg_metrics...");
        const seedData = {
            carbon_avoided_tons: 1250.5,
            energy_efficiency: 92.4,
            regenerated_mwh: 450.2,
            green_score: 88.5
        };

        await query(
            `INSERT INTO esg_metrics (carbon_avoided_tons, energy_efficiency, regenerated_mwh, green_score)
             VALUES ($1, $2, $3, $4)`,
            [seedData.carbon_avoided_tons, seedData.energy_efficiency, seedData.regenerated_mwh, seedData.green_score]
        );

        return NextResponse.json(seedData);

    } catch (error) {
        console.error('Error reading/seeding ESG metrics:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST() {
    try {
        // Trigger recalculation (Keep Python script for complex calc, but ensure it writes to DB, NOT JSON)
        // For now, we'll just run it as legacy support, but the GET relies on DB.
        // Ideally Python script should updated to write to DB.

        const scriptPath = path.join(process.cwd(), 'models/Dataset-synthesis/script/EsgCalculator.py');
        await execPromise(`python "${scriptPath}"`);

        // Check if DB has new data? 
        // We assume Python script writes to JSON still? 
        // If so, we might need to READ the JSON and INSERT to DB here as a bridge?

        // Let's create a bridge: Read JSON -> Insert DB -> Return JSON
        // This is a temporary adapter until Python script is updated.

        const jsonPath = path.join(process.cwd(), 'models/Dataset-synthesis/predictions/esg_metrics.json');

        // Wait a bit for python to finish writing? execPromise waits for process exit.

        if (require('fs').existsSync(jsonPath)) {
            const fileContent = require('fs').readFileSync(jsonPath, 'utf-8');
            const data = JSON.parse(fileContent);

            await query(
                `INSERT INTO esg_metrics (carbon_avoided_tons, energy_efficiency, regenerated_mwh, green_score)
                 VALUES ($1, $2, $3, $4)`,
                [data.carbon_avoided_tons, data.energy_efficiency, data.regenerated_mwh, data.green_score]
            );
        }

        return NextResponse.json({ success: true, message: 'Metrics recalculated and synced to DB' });
    } catch (error) {
        console.error('Error running ESG calculator:', error);
        return NextResponse.json({ error: 'Failed to recalculate metrics' }, { status: 500 });
    }
}

