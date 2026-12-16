# Vapi (voice agents, calls and phone numbers)

[Vapi](https://vapi.ai) runs the actual voice conversations. Castform keeps
its own copy of each agent, call and phone number in D1 and mirrors them to
Vapi through its REST API (`https://api.vapi.ai`).

## What Castform does with Vapi

| Castform feature                           | Vapi API                                                                                                         | Route                      |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Create / update / delete an agent          | `POST/PATCH/DELETE /assistant` (the Castform agent ID is the Vapi assistant ID)                                  | `/api/agents`              |
| Booking tool on an agent                   | `POST/DELETE /tool`, an `apiRequest` tool that calls `<API_BASE_URL>/api/book-meeting?userId=<account>`               | `/api/agents`              |
| Outbound call to one contact               | `POST /call/phone`                                                                                               | `POST /api/calls`          |
| Campaign: call up to 100 selected contacts | `POST /call/phone` per contact, with the contact's `name`, `email`, `phone_number` and `info` as variable values | `POST /api/calls/batch`    |
| Refresh a call's details                   | `GET /call/:id`                                                                                                  | `GET /api/calls/[id]`      |
| Connect a phone number                     | `POST /phone-number` with `provider: "twilio"` and the user's Twilio SID, auth token and number                  | `POST /api/phone-numbers`  |
| Inbound calls                              | `PATCH /phone-number/:id` with `assistantId`                                                                     | `PATCH /api/phone-numbers` |
| Call results                               | Webhook from Vapi                                                                                                | `POST /api/webhooks/vapi`  |

Calls are stored in `Calls` with the Vapi call ID as their `id`. Phone numbers
are bring-your-own Twilio numbers; Castform does not buy numbers.

## Setup

1. Create an account at [dashboard.vapi.ai](https://dashboard.vapi.ai).
2. Copy the **private** API key (Organization → API Keys) into
   `VAPI_PRIVATE_KEY`. The public key is not used.
3. Set the **Server URL** for your organization to
   `https://<your-domain>/api/webhooks/vapi`.
4. Optional but recommended: pick a random string, set it as the server URL
   secret in Vapi and as `VAPI_SECRET` in Castform. The webhook then rejects
   requests whose `x-vapi-secret` header does not match.
5. Set `API_BASE_URL` to the public URL of the app so the `book_meeting`
   tool can reach `/api/book-meeting`.

## Webhook

`/api/webhooks/vapi` handles two message types and ignores the rest:

- `status-update` with `status: "ended"`: sets the call's `status`
  (`completed` or `customer-busy`) and `end_reason`.
- `end-of-call-report`: additionally stores `cost`, `transcript`,
  `recording_url` and `duration`, then runs usage billing
  (`checkAndChargeUsage` in `app/server/services/billing.service.ts`).

The handler looks the call up by Vapi call ID and returns 404 for calls that
Castform did not create (for example inbound calls), so those are not
recorded yet.

## Booking tool

When an agent has the `book_meeting` tool, Castform creates a Vapi `apiRequest`
tool pointing at `/api/book-meeting`. When `VAPI_SECRET` is set, the tool
sends it as a static `x-vapi-secret` header and `/api/book-meeting` rejects
requests without it (agents created before you set the secret pick it up the
next time they are saved). During a call the assistant sends
`dateTime` (ISO 8601), `attendeeEmail` and `description`; Castform books a
30-minute event in the account's connected Google Calendar
(see [google.md](google.md)). An agent cannot enable the tool until a
calendar is connected.

## Local development

Vapi must reach your machine for webhooks and the booking tool. Expose the
dev server with a tunnel and use its URL:

```bash
cloudflared tunnel --url http://localhost:3000   # or ngrok http 3000
```

Set `API_BASE_URL` in `.dev.vars` to the tunnel URL, restart `npm run dev`,
and set the Vapi Server URL to `<tunnel>/api/webhooks/vapi`. Outbound calls
and agent creation work without a tunnel; only the callbacks need it.
