import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const station = searchParams.get('station');

    if (!station) {
        return NextResponse.json({ error: 'Station parameter is required' }, { status: 400 });
    }

    // Determine Backend URL
    // In Docker, it should be http://backend-api:8000
    // In Local Dev, it should be http://127.0.0.1:8000
    // We try to use an env var, default to localhost for dev convenience
    const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8000';

    // Construct the endpoint URL matching the FastAPI structure: /api/v1/predict/{station_name}
    const apiUrl = `${BACKEND_URL}/api/v1/predict/${encodeURIComponent(station)}`;

    console.log(`[Proxy] Fetching prediction from: ${apiUrl}`);

    try {
        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            // fast timeout to avoid hanging if backend is unreachable
            signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) {
            console.error(`[Proxy] Backend responded with status: ${response.status}`);
            return NextResponse.json(
                { error: `Backend error: ${response.statusText}` },
                { status: response.status }
            );
        }

        const data = await response.json();
        return NextResponse.json(data);

    } catch (error) {
        console.error('[Proxy] Error fetching from backend:', error);
        return NextResponse.json(
            { error: 'Failed to connect to prediction service' },
            { status: 502 }
        );
    }
}
