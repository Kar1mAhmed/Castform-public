import {
  BookUser,
  Bot,
  Building2,
  Calendar,
  CreditCard,
  LayoutDashboard,
  PhoneCall,
  PhoneIncoming,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Only shown when working in your own (personal) account. */
  personalOnly?: boolean;
}

export interface NavGroup {
  /** Optional group heading. */
  label?: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    items: [{ name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Calling',
    items: [
      { name: 'Agents', href: '/agents', icon: Bot },
      { name: 'Calls', href: '/calls', icon: PhoneCall },
      { name: 'Contacts', href: '/contacts', icon: BookUser },
      { name: 'Phone number', href: '/phone-number', icon: PhoneIncoming },
      { name: 'Calendar', href: '/calendar', icon: Calendar },
    ],
  },
  {
    label: 'Account',
    items: [
      { name: 'Teams', href: '/teams', icon: UsersRound },
      { name: 'Organization', href: '/organization', icon: Building2 },
      { name: 'Billing', href: '/billing', icon: CreditCard, personalOnly: true },
    ],
  },
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
