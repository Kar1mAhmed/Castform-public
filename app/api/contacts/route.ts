import { NextRequest, NextResponse } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';
import { D1Database } from '@cloudflare/workers-types';
import { z } from 'zod';
import { isValidPhoneNumber, parsePhoneNumber } from 'libphonenumber-js';
import { auth } from '@/lib/auth';
import { checkUserCallEligibility } from '@/lib/billing';
import { getEffectiveUserId } from '@/lib/context';

export const runtime = 'edge'

// Custom phone validation function
const validateAndFormatPhone = (phone: string): string => {
    if (!phone || phone.trim() === '') {
        throw new Error('Phone number is required');
    }

    let originalPhone = phone.trim();

    // Auto-add + if missing
    if (!originalPhone.startsWith('+')) {
        originalPhone = '+' + originalPhone;
    }

    // Basic format check: must start with + and contain only digits after that
    if (!originalPhone.startsWith('+') || !/^\+\d+$/.test(originalPhone)) {
        throw new Error('Invalid phone number format');
    }

    // Validate with libphonenumber-js
    if (!isValidPhoneNumber(originalPhone)) {
        throw new Error('Invalid phone number');
    }

    return originalPhone; // Keep original format
};

const createContactSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    phone_number: z.string().transform(validateAndFormatPhone),
    list_id: z.number(),
    email: z.preprocess(
        (val) => (val === "" || val === null || val === undefined ? null : val),
        z.string().email().optional().nullable()
    ),
    info: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const effectiveUserId = await getEffectiveUserId(req);
    const { searchParams } = new URL(req.url);
    const listId = searchParams.get('listId');

    try {
        const db: D1Database = getRequestContext().env.CASTFORM_DB;

        if (listId) {
            // Fetch contacts for a specific list
            const list = await db.prepare('SELECT * FROM ContactLists WHERE id = ? AND user_id = ?').bind(listId, effectiveUserId).first();

            if (!list) {
                return NextResponse.json({ error: 'Contact list not found or access denied' }, { status: 404 });
            }

            const { results: contacts } = await db.prepare('SELECT * FROM Contacts WHERE list_id = ?').bind(listId).all();
            return NextResponse.json(contacts);
        } else {
            // Fetch all contact lists for the user
            const { results: contactLists } = await db.prepare('SELECT * FROM ContactLists WHERE user_id = ?').bind(effectiveUserId).all();
            return NextResponse.json(contactLists);
        }
    } catch (error) {
        console.error('Error fetching data:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const effectiveUserId = await getEffectiveUserId(req);
    const eligibility = await checkUserCallEligibility(effectiveUserId);
    if (!eligibility.canMakeCall) {
        return NextResponse.json({
            error: 'Creating contact failed, make sure you have a valid subscription',
            reason: eligibility.reason,
            currentUsage: eligibility.currentUsage,
            usageLimit: eligibility.thresholdAmount,
            subscriptionStatus: eligibility.subscriptionStatus
        }, { status: 403 });
    }

    try {
        const body = await req.json();
        const parsedBody = createContactSchema.safeParse(body);

        if (!parsedBody.success) {
            return NextResponse.json({ error: 'Invalid input', details: parsedBody.error.format() }, { status: 400 });
        }

        const { name, phone_number, list_id, email, info } = parsedBody.data;

        const db: D1Database = getRequestContext().env.CASTFORM_DB;

        // The target list must belong to the active account
        const list = await db.prepare('SELECT id FROM ContactLists WHERE id = ? AND user_id = ?')
            .bind(list_id, effectiveUserId).first();
        if (!list) {
            return NextResponse.json({ error: 'Contact list not found or access denied' }, { status: 404 });
        }

        const stmt = db.prepare(
            'INSERT INTO Contacts (id, name, phone_number, list_id, email, info) VALUES (?, ?, ?, ?, ?, ?)'
        ).bind(crypto.randomUUID(), name, phone_number, list_id, email, info);

        await stmt.run();

        return NextResponse.json({ success: true }, { status: 201 });
    } catch (error) {
        console.error('Error creating contact:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
