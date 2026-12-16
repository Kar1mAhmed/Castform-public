const useCases = [
  {
    title: 'Appointment setting',
    who: 'Clinics, salons, home services',
    description:
      'Call patients and customers who are due for a visit, offer open slots and book them without a front-desk call queue.',
  },
  {
    title: 'Lead follow-up',
    who: 'Sales and real estate teams',
    description:
      'Reach every new lead within minutes, qualify them with your questions and put interested ones on a rep’s calendar.',
  },
  {
    title: 'Inbound reception',
    who: 'Small offices and agencies',
    description:
      'Answer your number after hours or during busy periods, answer common questions and take bookings.',
  },
];

export default function UseCases() {
  return (
    <section className="border-t bg-card py-20 sm:py-28">
      <div className="container">
        <h2 className="max-w-2xl text-display-sm sm:text-[2.5rem] sm:leading-[1.1]">Made for teams that live on the phone.</h2>
        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-3">
          {useCases.map((useCase) => (
            <article key={useCase.title} className="bg-card p-7 sm:p-8">
              <h3 className="text-xl font-bold">{useCase.title}</h3>
              <p className="mt-1 text-sm font-medium text-primary">{useCase.who}</p>
              <p className="mt-4 leading-relaxed text-muted-foreground">{useCase.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
