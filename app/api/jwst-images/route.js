import { NextResponse } from 'next/server';

const API_BASE = 'https://api.jwstapi.com';

export async function GET(request) {
    const apiKey = process.env.JWST_API_KEY;
    if (!apiKey) {
        console.error('JWST_API_KEY is not set in the environment.');
        return NextResponse.json([], { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const perPage = searchParams.get('perPage') || '12';

    try {
        const res = await fetch(
            `${API_BASE}/all/type/jpg?perPage=${perPage}&page=${page}`,
            {
                headers: { 'X-API-KEY': apiKey },
                next: { revalidate: 3600 },
            }
        );

        if (!res.ok) {
            throw new Error(`JWST API returned ${res.status}`);
        }

        const data = await res.json();
        return NextResponse.json(data.body || []);
    } catch (error) {
        console.error('JWST API error:', error);
        return NextResponse.json([], { status: 500 });
    }
}
