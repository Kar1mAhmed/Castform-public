import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRequestContext } from '@cloudflare/next-on-pages';
import { nanoid } from 'nanoid';

export const runtime = 'edge';

// Upload organization logo
export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { env } = getRequestContext();
        const CASTFORM_R2 = env.CASTFORM_R2;

        if (!CASTFORM_R2) {
            console.error('R2 bucket binding not found. Available env keys:', Object.keys(env));
            return NextResponse.json({ error: 'R2 bucket not configured' }, { status: 500 });
        }

        const formData = await request.formData();
        const file = formData.get('logo') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json({
                error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.'
            }, { status: 400 });
        }

        // Validate file size (max 5MB)
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            return NextResponse.json({
                error: 'File too large. Maximum size is 5MB.'
            }, { status: 400 });
        }

        // Generate unique filename
        const fileExtension = file.name.split('.').pop();
        const fileName = `logo/${session.user.id}.${fileExtension}`;

        // Upload to R2
        const arrayBuffer = await file.arrayBuffer();
        const uploadResponse = await CASTFORM_R2.put(fileName, arrayBuffer, {
            httpMetadata: {
                contentType: file.type,
            },
        });

        if (!uploadResponse) {
            return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
        }

        const logoUrl = fileName;

        // Update or create organization record
        const orgId = nanoid();
        const now = new Date().toISOString();

        // Check if organization exists
        const db: D1Database = getRequestContext().env.CASTFORM_DB;

        const existingOrg = await db.prepare(
            'SELECT id FROM Organizations WHERE user_id = ?'
        ).bind(session.user.id).first();

        if (existingOrg) {
            // Update existing organization
            await db.prepare(
                'UPDATE Organizations SET logo_url = ?, updated_at = ? WHERE user_id = ?'
            ).bind(logoUrl, now, session.user.id).run();
        } else {
            // Create new organization
            await db.prepare(
                'INSERT INTO Organizations (id, user_id, name, logo_url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
            ).bind(orgId, session.user.id, session.user.name || 'My Organization', logoUrl, now, now).run();
        }

        return NextResponse.json({
            logoUrl: logoUrl,
            organizationName: session.user.name || 'My Organization'
        });

    } catch (error) {
        console.error('Logo upload error:', error);
        return NextResponse.json({
            error: 'Internal server error'
        }, { status: 500 });
    }
}

// Get organization logo
export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { env } = getRequestContext();

        // Get organization data
        const org = await env.CASTFORM_DB.prepare(
            'SELECT logo_url, name FROM Organizations WHERE user_id = ?'
        ).bind(session.user.id).first();

        return NextResponse.json({
            logoUrl: org?.logo_url || null,
            organizationName: org?.name || null
        });

    } catch (error) {
        console.error('Get logo error:', error);
        return NextResponse.json({
            error: 'Internal server error'
        }, { status: 500 });
    }
}

// Delete organization logo
export async function DELETE(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { env } = getRequestContext();

        // Get current logo URL to delete from R2
        const org = await env.CASTFORM_DB.prepare(
            'SELECT logo_url FROM Organizations WHERE user_id = ?'
        ).bind(session.user.id).first();

        if (org?.logo_url) {
            // The logo_url from DB is the R2 key
            const r2Key = org.logo_url as string;
            // Delete from R2
            await (env as any).CASTFORM_R2.delete(r2Key);
        }

        // Update organization record to remove logo
        await env.CASTFORM_DB.prepare(
            'UPDATE Organizations SET logo_url = NULL, updated_at = ? WHERE user_id = ?'
        ).bind(new Date().toISOString(), session.user.id).run();

        return NextResponse.json({
            success: true,
            message: 'Logo deleted successfully'
        });

    } catch (error) {
        console.error('Delete logo error:', error);
        return NextResponse.json({
            error: 'Internal server error'
        }, { status: 500 });
    }
}
