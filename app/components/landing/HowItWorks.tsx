const steps = [
  {
    title: 'Create an agent',
    description: 'Describe what the agent should say and do, then choose its voice and language.',
  },
  {
    title: 'Connect a phone number',
    description: 'Your agents call from it and answer calls that come in on it.',
  },
  {
    title: 'Add your contacts',
    description: 'Upload a CSV or add people one by one, organised into lists.',
  },
  {
    title: 'Launch and review',
    description: 'Start a campaign, then read transcripts and see booked meetings in your dashboard.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t py-20 sm:py-28">
      <div className="container">
        <h2 className="max-w-2xl text-display-sm sm:text-[2.5rem] sm:leading-[1.1]">
          From sign-up to first call in an afternoon.
        </h2>

        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {steps.map((step, index) => (
            <li key={step.title} className="relative">
              <div className="flex items-center gap-4">
                <span className="tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-primary text-sm font-bold text-primary">
                  {index + 1}
                </span>
                {index < steps.length - 1 && <span aria-hidden className="hidden h-px flex-1 bg-border lg:block" />}
              </div>
              <h3 className="mt-5 text-lg font-bold">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
