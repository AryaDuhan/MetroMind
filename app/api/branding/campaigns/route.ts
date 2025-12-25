import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
    try {
        const result = await query('SELECT * FROM ad_campaigns ORDER BY name ASC');
        const campaigns = result.rows.map(row => ({
            id: row.id,
            name: row.name,
            advertiserId: row.advertiser_id,
            status: row.status,
            achievedPercent: row.achieved_percent,
            inCharge: row.in_charge,
            adType: row.ad_type,
            trains: row.trains || [],
            predictionTargetDate: row.prediction_target_date ? new Date(row.prediction_target_date).toISOString().split('T')[0] : null,
            alerts: row.alerts || []
        }));
        return NextResponse.json(campaigns);
    } catch (error) {
        console.error("Error fetching campaigns:", error);
        return NextResponse.json({ error: "Failed to fetch campaigns" }, { status: 500 });
    }
}
