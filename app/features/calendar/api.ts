/**
 * Calendar integration goes through server actions rather than route
 * handlers; this module is the single client-side entry point to them.
 */
export { connectGoogleCalendar, createTestBooking, disconnectCalendar } from '@/actions/calendar';
