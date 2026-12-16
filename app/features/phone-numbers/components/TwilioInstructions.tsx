import { Alert } from '@/components/ui';

const link = 'font-medium text-primary hover:underline';

export function TwilioInstructions() {
  return (
    <Alert variant="info" title="Important Twilio Setup Requirements">
      <ul className="list-inside list-disc space-y-1">
        <li>
          Your <strong>Account SID</strong> and <strong>Auth Token</strong> are on the main page of
          your{' '}
          <a
            href="https://console.twilio.com/"
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            Twilio Console
          </a>
          .
        </li>
        <li>
          Use a <strong>Phone Number</strong> that you have purchased from Twilio.
        </li>
        <li>
          <strong>Paid Account Required:</strong> You must have a paid Twilio account to make calls
          to any phone number.
        </li>
        <li>
          <strong>Enable Geo Permissions:</strong> Make sure you enable geo locations you want to
          call in your{' '}
          <a
            href="https://console.twilio.com/us1/develop/voice/settings/geo-permissions"
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            Twilio Dashboard
          </a>
          .
        </li>
      </ul>
    </Alert>
  );
}
