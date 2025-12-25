import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
    try {
        const result = await query('SELECT * FROM advertiser_contracts ORDER BY name ASC');
        // Convert snake_case to camelCase for frontend
        const contracts = result.rows.map(row => ({
            id: row.id,
            name: row.name,
            contractedHours: row.contracted_hours,
            exposedHours: row.exposed_hours,
            revenueTarget: row.revenue_target,
            revenueEarned: row.revenue_earned
        }));
        return NextResponse.json(contracts);
    } catch (error) {
        console.error("Error fetching contracts:", error);
        return NextResponse.json({ error: "Failed to fetch contracts" }, { status: 500 });
    }
}
