"use client";

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import AuthModal from '@/components/auth/AuthModal';

export default function Header() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isLoading = status === 'loading';
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  // Redirect to dashboard if user is authenticated
  useEffect(() => {
    if (session && status === 'authenticated') {
      router.push('/dashboard');
    }
  }, [session, status, router]);

  return (
    <>
    <header className="fixed top-0 left-0 right-0 z-50 px-4 py-3 md:px-6 md:py-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
      <div className="container mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center">
          <Image
            src="/castform-logo-transparent.png"
            alt="Castform"
            width={140}
            height={32}
            className="h-8 w-auto"
            priority
          />
        </Link>
        <nav className="hidden md:flex items-center space-x-6">
          <Link href="/#features" className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
            Features
          </Link>
          <Link href="/#pricing" className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
            Pricing
          </Link>
          <Link href="/#contact" className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
            Contact
          </Link>
        </nav>
        <div className="flex items-center space-x-4">
          {/* Authenticated users are automatically redirected to dashboard */}
        </div>
      </div>
    </header>

    {/* Modal rendered outside header to avoid z-index issues */}
    <AuthModal
      isOpen={isAuthModalOpen}
      onClose={() => setIsAuthModalOpen(false)}
      initialMode={authMode}
    />
    </>
  );
} 