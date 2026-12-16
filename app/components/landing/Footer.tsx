import { Logo } from '@/components/ui/logo';

const links = [
  { name: 'Product', href: '#product' },
  { name: 'How it works', href: '#how-it-works' },
  { name: 'Pricing', href: '#pricing' },
];

export default function Footer() {
  return (
    <footer className="border-t">
      <div className="container flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="text-sm text-muted-foreground">AI voice agents for outbound and inbound calls.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground">
              {link.name}
            </a>
          ))}
        </nav>
      </div>
      <div className="container border-t py-6 text-sm text-muted-foreground">
        &copy; {new Date().getFullYear()} Castform. All rights reserved.
      </div>
    </footer>
  );
}
