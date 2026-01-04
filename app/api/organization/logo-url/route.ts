import { type NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');

    if (!key) {
        return NextResponse.json({ error: 'Missing key' }, { status: 400 });
    }

    try {
        const { env } = getRequestContext();
        console.log('Available env keys:', Object.keys(env));

        const CASTFORM_R2 = env.CASTFORM_R2;

        if (!CASTFORM_R2) {
            console.error('R2 bucket binding (CASTFORM_R2) not found in env.');
            return NextResponse.json({ error: 'R2 bucket not configured on the server.' }, { status: 500 });
        }

        const object = await CASTFORM_R2.get(key);

        if (object === null) {
            return NextResponse.json({ error: 'Object not found' }, { status: 404 });
        }

        console.log('Object found:', object);
        const headers = new Headers();
        headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
        headers.set('Content-Length', object.size.toString());
        headers.set('ETag', object.httpEtag);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');

        console.log('Headers:', headers);
        return new Response(object.body, {
            headers,
        });

    } catch (error) {
        console.error('Error fetching from R2:', JSON.stringify(error, null, 2));
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
