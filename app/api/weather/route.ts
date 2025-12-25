import { NextResponse } from 'next/server';

export async function GET() {
    try {
        // Kochi Coordinates: 9.9312° N, 76.2673° E
        const response = await fetch(
            'https://api.open-meteo.com/v1/forecast?latitude=9.9312&longitude=76.2673&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&timezone=auto'
        );

        if (!response.ok) {
            throw new Error('Failed to fetch weather data');
        }

        const data = await response.json();

        // Map WMO Weather Codes to readable status
        // https://open-meteo.com/en/docs
        const code = data.current.weather_code;
        let condition = "Clear";
        let impact = "Optimal Conditions";
        let impactLevel = "low"; // low, medium, high

        if (code >= 51 && code <= 67) {
            condition = "Rain";
            impact = "Wet Tracks: Braking Distance +10%";
            impactLevel = "medium";
        } else if (code >= 71 && code <= 77) {
            condition = "Snow"; // Unlikely in Kochi, but good to handle
            impact = "Caution: Slippery Tracks";
            impactLevel = "high";
        } else if (code >= 95) {
            condition = "Thunderstorm";
            impact = "High Risk: Check Overhead Lines";
            impactLevel = "high";
        } else if (data.current.temperature_2m > 35) {
            condition = "Hot";
            impact = "High HVAC Load Expected";
            impactLevel = "medium";
        }

        const weatherData = {
            temp: data.current.temperature_2m,
            humidity: data.current.relative_humidity_2m,
            wind: data.current.wind_speed_10m,
            condition: condition,
            impact: impact,
            impactLevel: impactLevel,
            isRaining: data.current.rain > 0
        };

        return NextResponse.json(weatherData);
    } catch (error) {
        console.error('Weather API Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch weather data' },
            { status: 500 }
        );
    }
}
