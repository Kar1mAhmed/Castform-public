import { Info } from 'lucide-react';

const link = 'text-primary hover:underline';

export function TwilioInstructions() {
  return (
    <aside className="flex items-start rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/30 dark:bg-blue-900/20">
      <Info
        className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-blue-500 dark:text-blue-400"
        aria-hidden="true"
      />
      <div className="text-sm text-gray-600 dark:text-gray-300">
        <p className="mb-2 font-semibold text-gray-800 dark:text-white">
          Important Twilio Setup Requirements
        </p>
        <ul className="list-inside list-disc space-y-1">
          <li>
            Your <strong>Account SID</strong> and <strong>Auth Token</strong> are on the main page
            of your{' '}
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
            <strong>Paid Account Required:</strong> You must have a paid Twilio account to make
            calls to any phone number.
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
      </div>
    </aside>
  );
}
