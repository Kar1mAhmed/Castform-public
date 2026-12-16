import type { Call } from '@/lib/types';

/**
 * Download a call recording. The recording lives on the telephony
 * provider's storage, so this is a plain cross-origin fetch (no API client).
 */
export async function downloadCallRecording(call: Pick<Call, 'id' | 'recording_url'>) {
  if (!call.recording_url) {
    throw new Error('No recording available for this call');
  }

  const response = await fetch(call.recording_url);
  if (!response.ok) throw new Error('Failed to download recording');

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `call-${call.id}-recording.mp3`;
  document.body.appendChild(anchor);
  anchor.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(anchor);
}
