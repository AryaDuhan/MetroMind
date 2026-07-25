import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get('city') || 'delhi';

    const jsonPath = path.join(process.cwd(), 'scripts/kpi_metrics.json');
    let metricsData: any = { delhi: {}, kochi: {} };
    
    if (fs.existsSync(jsonPath)) {
        const fileContents = fs.readFileSync(jsonPath, 'utf8');
        metricsData = JSON.parse(fileContents);
    }

    if (city === 'delhi') {
      const d = metricsData['delhi'] || {};
      return NextResponse.json({
        city: 'delhi',
        system: 'Delhi Metro Rail Corporation (DMRC)',
        readiness: d.readiness || "N/A",
        readinessChange: d.readinessChange || "No data",
        punctuality: d.punctuality || "N/A",
        punctualityChange: d.punctualityChange || "No data",
        activeTrains: d.activeTrains || "N/A",
        activeTrainsChange: d.activeTrainsChange || "No data",
        criticalAlerts: d.criticalAlerts || "N/A",
        criticalAlertsChange: d.criticalAlertsChange || "No data",
        totalTrains: d.totalTrains || 342,
        totalStations: d.totalStations || 288,
        dataMode: "Real DMRC Telemetry & KPD Logs",
        lastUpdated: new Date().toISOString()
      });
    }

    const k = metricsData['kochi'] || {};
    return NextResponse.json({
      city: 'kochi',
      system: 'Kochi Metro Rail Limited (KMRL)',
      readiness: k.readiness || "N/A",
      readinessChange: k.readinessChange || "No data",
      punctuality: k.punctuality || "N/A",
      punctualityChange: k.punctualityChange || "No data",
      activeTrains: k.activeTrains || "N/A",
      activeTrainsChange: k.activeTrainsChange || "No data",
      criticalAlerts: k.criticalAlerts || "N/A",
      criticalAlertsChange: k.criticalAlertsChange || "No data",
      totalTrains: k.totalTrains || 25,
      totalStations: k.totalStations || 25,
      dataMode: "Domain-Adapted AI Predictive Twin",
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error fetching fleet KPIs:', error);
    return NextResponse.json({ error: 'Failed to fetch KPIs' }, { status: 500 });
  }
}
