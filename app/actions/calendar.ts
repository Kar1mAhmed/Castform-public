'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import * as calendarService from '@/server/services/calendar.service';

export async function connectGoogleCalendar() {
    const session = await auth();
    if (!session?.user?.id) {
        throw new Error('User must be authenticated to connect a calendar.');
    }

    redirect(calendarService.getAuthorizationUrl(session.user.id));
}

export async function disconnectCalendar(userId: string) {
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
    const event = await calendarService.createCalendarEvent(userId, { summary, description, startTime, endTime, timeZone });
    revalidatePath('/calendar');
    return event;
}

export async function createTestBooking(userId: string) {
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
    const event = await calendarService.createCalendarEvent(userId, input);
    revalidatePath('/calendar');
    return event;
}
