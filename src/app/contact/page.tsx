// ============================================================
// Contact Page — 2 Sections
// Server Component shell with client-side ContactFormClient
// ============================================================

import type { Metadata } from 'next';
import { SITE_NAME, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_LOCATION, SOCIAL_LINKS, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { ContactFormClient } from './ContactFormClient';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { InstagramIcon, FacebookIcon, TikTokIcon } from '@/components/ui/SocialIcons';
import Link from 'next/link';

// ─── Metadata ─────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'اتصل بنا',
  description:
    'تواصل مع أبو سفيان للاستفسارات وحجز الاستشارات. يمكنك التواصل عبر واتساب أو البريد الإلكتروني أو نموذج الاتصال.',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: `اتصل بنا | ${SITE_NAME}`,
    description:
      'تواصل مع أبو سفيان للاستفسارات وحجز الاستشارات.',
  },
};

// ─── Page Component ───────────────────────────────────────────

export default function ContactPage() {
  return (
    <>
      {/* ── Section 1: Page Header ── */}
      <section className="section pb-0">
        <div className="container text-center">
          <div className="inline-block bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-sm rounded-[var(--radius-lg)] px-8 py-6">
            <h1 className="text-3xl md:text-4xl font-bold">تواصل معنا</h1>
            <p className="text-text-secondary mt-2 max-w-lg mx-auto">
              يسعدنا التواصل معك! أرسل لنا استفسارك وسنرد عليك في أقرب وقت
            </p>
          </div>
        </div>
      </section>

      {/* ── Section 2: Contact Form + Details ── */}
      <section className="section">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 max-w-5xl mx-auto">
            {/* Form — takes 3/5 columns */}
            <div className="lg:col-span-3">
              <ContactFormClient />
            </div>

            {/* Contact Details — takes 2/5 columns */}
            <div className="lg:col-span-2">
              <ContactDetails />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// ─── Contact Details ──────────────────────────────────────────

function ContactDetails() {
  const contactItems = [
    {
      icon: <Phone className="w-5 h-5 text-accent" />,
      label: 'واتساب',
      value: CONTACT_PHONE,
      href: `https://wa.me/${CONTACT_PHONE.replace(/^\+/, '')}`,
    },
    {
      icon: <Mail className="w-5 h-5 text-accent" />,
      label: 'البريد الإلكتروني',
      value: CONTACT_EMAIL,
      href: `mailto:${CONTACT_EMAIL}`,
    },
    {
      icon: <MapPin className="w-5 h-5 text-accent" />,
      label: 'الموقع',
      value: CONTACT_LOCATION,
    },
  ];

  const socialLinks = [
    { icon: <FacebookIcon size={20} />, href: SOCIAL_LINKS.facebook, label: 'فيسبوك' },
    { icon: <InstagramIcon size={20} />, href: SOCIAL_LINKS.instagram, label: 'إنستغرام' },
    { icon: <TikTokIcon size={20} />, href: SOCIAL_LINKS.tiktok, label: 'تيك توك' },
  ];

  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 space-y-6">
      {/* Contact Info */}
      <div className="space-y-4">
        <h3 className="font-semibold text-text-primary">معلومات التواصل</h3>
        {contactItems.map((item, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="flex-shrink-0 w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center">
              {item.icon}
            </span>
            <div>
              <p className="text-xs text-text-muted">{item.label}</p>
              {item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-text-primary hover:text-accent transition-colors"
                >
                  {item.value}
                </a>
              ) : (
                <p className="text-sm text-text-primary">{item.value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div className="border-t border-glass-white-10" />

      {/* Social Links */}
      <div>
        <h3 className="font-semibold text-text-primary mb-4">تابعني على</h3>
        <div className="flex flex-wrap gap-3">
          {socialLinks.map((social, i) => (
            <Link
              key={i}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--color-bg-secondary)] hover:bg-glass-white-10 border border-glass-white-10 transition-all duration-150"
              aria-label={social.label}
            >
              <span className="text-text-secondary hover:text-accent transition-colors">
                {social.icon}
              </span>
              <span className="text-xs text-text-muted">{social.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
