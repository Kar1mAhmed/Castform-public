'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/server/auth';
import * as calendarService from '@/server/services/calendar.service';

/**
 * Server actions are public POST endpoints, so every action that takes a
 * userId must check it belongs to the signed-in user.
 */
async function requireCalendarOwner(userId: string) {
    const session = await auth();
    if (!session?.user?.id || session.user.id !== userId) {
        throw new Error('Not authorized to manage this calendar.');
    }
}

export async function connectGoogleCalendar() {
    const session = await auth();
    if (!session?.user?.id) {
        throw new Error('User must be authenticated to connect a calendar.');
    }

    // A random state bound to this browser via an httpOnly cookie protects the
    // callback against login-CSRF (connecting an attacker's Google account).
    const state = calendarService.createOAuthState();
    (await cookies()).set(calendarService.OAUTH_STATE_COOKIE, state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/oauth/google',
        maxAge: calendarService.OAUTH_STATE_MAX_AGE_SECONDS,
    });

    redirect(calendarService.getAuthorizationUrl(state));
}

export async function disconnectCalendar(userId: string) {
    await requireCalendarOwner(userId);
    await calendarService.deleteCalendarConnection(userId);
    revalidatePath('/calendar');
}

export async function createBooking(
    userId: string,
    summary: string,
    description: string,
    startTime: Date,
    endTime: Date,
    timeZone: string = 'UTC'
) {
    await requireCalendarOwner(userId);
    const event = await calendarService.createCalendarEvent(userId, { summary, description, startTime, endTime, timeZone });
    revalidatePath('/calendar');
    return event;
}

export async function createTestBooking(userId: string) {
    await requireCalendarOwner(userId);
    await calendarService.createTestBooking(userId);
    revalidatePath('/calendar');
}

interface CreateMeetingParams {
    userId: string;
    summary: string;
    description: string;
    startTime: Date;
    endTime: Date;
    attendees: { email: string }[];
    timeZone?: string;
}

export async function createMeeting({ userId, ...input }: CreateMeetingParams) {
    await requireCalendarOwner(userId);
    const event = await calendarService.createCalendarEvent(userId, input);
    revalidatePath('/calendar');
    return event;
}
