// ============================================================
// FooterClient — Wires the Footer with site data
// ============================================================

import React from 'react';
import {
  SITE_NAME,
  NAV_LINKS,
  SOCIAL_LINKS,
  CONTACT_PHONE,
  CONTACT_EMAIL,
  CONTACT_LOCATION,
} from '@/lib/constants';
import { Footer } from './Footer';

import {
  TikTokIcon,
  InstagramIcon,
  FacebookIcon,
} from '@/components/ui/SocialIcons';

const SOCIAL_ICONS = [
  { platform: 'facebook', href: SOCIAL_LINKS.facebook, icon: <FacebookIcon /> },
  { platform: 'instagram', href: SOCIAL_LINKS.instagram, icon: <InstagramIcon /> },
  { platform: 'tiktok', href: SOCIAL_LINKS.tiktok, icon: <TikTokIcon /> },
];

const QUICK_LINKS = [
  ...NAV_LINKS.map((link) => ({
    label: link.label,
    href: link.href,
  })),
  { label: 'تفعيل كود', href: '/redeem-code' },
];

const SERVICE_LINKS = [
  { label: 'الاستشارات', href: '/consultations' },
  { label: 'الدورات', href: '/courses' },
  { label: 'التحقق من الشهادة', href: '/verify-certificate' },
  { label: 'اتصل بنا', href: '/contact' },
];

export function FooterClient() {
  return (
    <Footer
      logo={SITE_NAME}
      quickLinks={QUICK_LINKS}
      serviceLinks={SERVICE_LINKS}
      contactInfo={{
        phone: CONTACT_PHONE,
        email: CONTACT_EMAIL,
        location: CONTACT_LOCATION,
      }}
      socialLinks={SOCIAL_ICONS}
    />
  );
}
