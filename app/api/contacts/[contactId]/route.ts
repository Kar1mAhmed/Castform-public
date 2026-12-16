import { NextRequest, NextResponse } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';
import { D1Database } from '@cloudflare/workers-types';
import { z } from 'zod';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { auth } from '@/lib/auth';
import { getEffectiveUserId } from '@/lib/context';

export const runtime = 'edge';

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

    // Validate with libphonenumber-js
    if (!isValidPhoneNumber(originalPhone)) {
        throw new Error('Invalid phone number');
    }

    return originalPhone;
};

const updateContactSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    phone_number: z.string().transform(validateAndFormatPhone),
    email: z.preprocess(
        (val) => (val === "" || val === null || val === undefined ? null : val),
        z.string().email().optional().nullable()
    ),
    age: z.preprocess(
        (val) => (val === "" || val === null ? null : Number(val)),
        z.number().optional().nullable()
    ),
    gender: z.string().optional().nullable(),
    location: z.string().optional().nullable(),
    job: z.string().optional().nullable(),
    info: z.string().optional().nullable(),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ contactId: string }> }) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const parsedBody = updateContactSchema.safeParse(body);

        if (!parsedBody.success) {
            return NextResponse.json({ error: 'Invalid input', details: parsedBody.error.format() }, { status: 400 });
        }

        const { name, phone_number, email, age, gender, location, job, info } = parsedBody.data;
        const { contactId } = await params;
        const effectiveUserId = await getEffectiveUserId(req);

        const db: D1Database = getRequestContext().env.CASTFORM_DB;

        // Since we removed the individual fields, we need to update the query to only use the remaining fields
        const stmt = db.prepare(
            'UPDATE Contacts SET name = ?, phone_number = ?, email = ?, info = ? WHERE id = ? AND list_id IN (SELECT id FROM ContactLists WHERE user_id = ?)'
        ).bind(name, phone_number, email, info, contactId, effectiveUserId);

        const { meta } = await stmt.run();
        if (!meta.changes) {
            return NextResponse.json({ error: 'Contact not found or access denied' }, { status: 404 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error updating contact:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ contactId: string }> }) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { contactId } = await params;
        const effectiveUserId = await getEffectiveUserId(req);
        const db: D1Database = getRequestContext().env.CASTFORM_DB;

        const stmt = db.prepare('DELETE FROM Contacts WHERE id = ? AND list_id IN (SELECT id FROM ContactLists WHERE user_id = ?)').bind(contactId, effectiveUserId);
        const { meta } = await stmt.run();
        if (!meta.changes) {
            return NextResponse.json({ error: 'Contact not found or access denied' }, { status: 404 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting contact:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
