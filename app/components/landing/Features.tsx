import { Bot, CalendarCheck, FileText, PhoneIncoming, PhoneOutgoing, Users, type LucideIcon } from 'lucide-react';

interface Capability {
  icon: LucideIcon;
  title: string;
  description: string;
}

const capabilities: Capability[] = [
  {
    icon: Bot,
    title: 'Build voice agents',
    description: 'Write the instructions, pick a voice and language, or start from a prompt template.',
  },
  {
    icon: PhoneOutgoing,
    title: 'Call whole contact lists',
    description: 'Import contacts from a CSV, choose an agent and launch a batch of outbound calls.',
  },
  {
    icon: PhoneIncoming,
    title: 'Answer your phone number',
    description: 'Connect a number and send inbound calls to the agent you choose.',
  },
  {
    icon: CalendarCheck,
    title: 'Book meetings during the call',
    description: 'Agents check your Google Calendar and book the slot while the caller is still on the line.',
  },
  {
    icon: FileText,
    title: 'Review every conversation',
    description: 'Each call is logged with its transcript, outcome and an AI summary.',
  },
  {
    icon: Users,
    title: 'Work as a team',
    description: 'Invite teammates to your account to share agents, contacts and one bill.',
  },
];

export default function Features() {
  return (
    <section id="product" className="scroll-mt-20 border-t bg-card py-20 sm:py-28">
      <div className="container grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-display-sm sm:text-[2.5rem] sm:leading-[1.1]">The whole phone workflow, in one place.</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            Castform covers the calls your team makes and takes: outreach, follow-ups, reception and scheduling.
          </p>
        </div>

        <ul className="grid gap-x-10 sm:grid-cols-2">
          {capabilities.map(({ icon: Icon, title, description }) => (
            <li key={title} className="border-t py-7 first:border-t-0 sm:[&:nth-child(2)]:border-t-0">
              <Icon className="h-5 w-5 text-primary" aria-hidden />
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
