import {
  HouseIcon,
  EnvelopeSimpleIcon,
  ChatsIcon,
  AtIcon,
  GearIcon,
} from '@phosphor-icons/react';

export interface NavigationItem {
  name: string;
  href: string;
  /**
   * Phosphor icons are components taking a `weight` prop, which React's
   * SVGProps type doesn't describe. Nav renders them at weight="light" for a
   * single consistent stroke weight across the set.
   */
  icon: React.ComponentType<{ weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill'; className?: string }>;
}

export const navigation: NavigationItem[] = [
  { name: 'Dashboard', href: '/app/dashboard', icon: HouseIcon },
  { name: 'Mailbox', href: '/app/mailbox', icon: EnvelopeSimpleIcon },
  { name: 'AI mailbox', href: '/app/ai-mailbox', icon: ChatsIcon },
  { name: 'Accounts', href: '/app/accounts', icon: AtIcon },
  { name: 'Settings', href: '/app/settings', icon: GearIcon },
];