import CTA from './components/landing/CTA';
import Features from './components/landing/Features';
import Footer from './components/landing/Footer';
import Header from './components/landing/Header';
import Hero from './components/landing/Hero';
import HowItWorks from './components/landing/HowItWorks';
import Pricing from './components/landing/Pricing';
import Testimonials from './components/landing/Testimonials';
import { AuthDialogProvider } from './components/landing/AuthDialogProvider';

export default function LandingPage() {
  return (
    <AuthDialogProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:shadow-md"
      >
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </AuthDialogProvider>
  );
}
