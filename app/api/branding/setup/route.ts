import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
    try {
        // Create Tables
        await query(`
            CREATE TABLE IF NOT EXISTS advertiser_contracts (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(100),
                contracted_hours INT,
                exposed_hours INT,
                revenue_target FLOAT,
                revenue_earned FLOAT
            );
        `);

        await query(`
            CREATE TABLE IF NOT EXISTS ad_campaigns (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(100),
                advertiser_id VARCHAR(50),
                status VARCHAR(20),
                achieved_percent INT,
                in_charge VARCHAR(100),
                ad_type VARCHAR(50),
                trains TEXT[],
                prediction_target_date DATE,
                alerts TEXT[]
            );
        `);

        // Seed Data (if empty)
        const check = await query('SELECT count(*) FROM advertiser_contracts');
        if (parseInt(check.rows[0].count) === 0) {
            await query(`
                INSERT INTO advertiser_contracts (id, name, contracted_hours, exposed_hours, revenue_target, revenue_earned) VALUES
                ('A-001', 'Acme Corp', 720, 680, 50000, 46500),
                ('A-002', 'Transit Foods', 360, 380, 28000, 29000),
                ('A-003', 'MetroBank', 240, 200, 20000, 17000);
            `);

            await query(`
                INSERT INTO ad_campaigns (id, name, advertiser_id, status, achieved_percent, in_charge, ad_type, trains, prediction_target_date, alerts) VALUES
                ('C-101', 'Acme Winter Push', 'A-001', 'ongoing', 92, 'Ravi Kumar', 'Full Wrap', ARRAY['T-001', 'T-007'], '2025-10-15', ARRAY[]::TEXT[]),
                ('C-102', 'Transit Foods Q4', 'A-002', 'upcoming', 0, 'Priya Nair', 'Interior Panels', ARRAY['T-015'], '2025-11-01', ARRAY['Low inventory']),
                ('C-103', 'MetroBank Savings', 'A-003', 'ongoing', 68, 'Ajay S', 'Exterior Panels', ARRAY['T-003', 'T-009'], '2025-10-10', ARRAY['Exposure deficit']);
            `);
        }

        return NextResponse.json({ message: "Branding tables setup successfully" });
    } catch (error) {
        console.error("Setup error:", error);
        return NextResponse.json({ error: "Setup failed", details: error }, { status: 500 });
    }
}
