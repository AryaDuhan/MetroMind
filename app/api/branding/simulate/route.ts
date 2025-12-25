import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { action } = body;

        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (action === 'rotation') {
            return NextResponse.json({ message: "Ad rotation applied successfully. Schedule updated." });
        } else if (action === 'simulation') {
            return NextResponse.json({ message: "Simulation completed. Impact analysis generated." });
        }

        return NextResponse.json({ message: "Action completed" });
    } catch (error) {
        return NextResponse.json({ error: "Simulation failed" }, { status: 500 });
    }
}
