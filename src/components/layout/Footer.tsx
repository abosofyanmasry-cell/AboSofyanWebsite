'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone, Mail, MapPin, ArrowUp, Shirt, Scissors, Ruler, Tag, ShoppingBag } from 'lucide-react';
import { SITE_NAME } from '@/lib/constants';
import { OccasionFooterBand } from '@/components/occasion/OccasionDecor';

export interface FooterProps {
  logo: string;
  quickLinks: { label: string; href: string }[];
  serviceLinks: { label: string; href: string }[];
  contactInfo: { phone: string; email: string; location: string };
  socialLinks: { platform: string; href: string; icon: React.ReactNode }[];
}

function Footer({
  logo,
  quickLinks,
  serviceLinks,
  contactInfo,
  socialLinks,
}: FooterProps) {
  const [showTop, setShowTop] = useState(false);
  const pathname = usePathname() || '';
  // صفحات الدورة/الباقة فيها شريط شراء ثابت أسفل الجوال/التابلت — نرفع الزر فوقه (نفس منطق زر واتساب)
  const hasBuyBar = /^\/(courses|course-bundle)\/[^/]+\/?$/.test(pathname);

  useEffect(() => {
    // requestAnimationFrame: تحديث واحد لكل إطار بدل كل حدث scroll (أداء أفضل)
    let ticking = false;
    const update = () => {
      setShowTop(window.scrollY > 600);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const name = logo || SITE_NAME;

  return (
    <>
    <OccasionFooterBand />
    <footer className="footer-root pt-20 pb-8 text-white">
      {/* زخارف الخلفية */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
          backgroundSize: '26px 26px',
          maskImage: 'linear-gradient(to bottom, black, transparent 80%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 80%)',
        }}
      />
      <div className="animate-blob pointer-events-none absolute -top-24 right-10 h-64 w-64 rounded-full bg-accent-500/20 blur-[90px]" />

      <div className="container relative z-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          {/* العلامة */}
          <div className="flex flex-col gap-5 md:col-span-4">
            <Link href="/" className="group inline-flex items-center gap-3 self-start">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-[var(--shadow-accent)] transition-transform duration-500 group-hover:rotate-[-10deg] group-hover:scale-110">
                <Shirt className="h-6 w-6" />
              </span>
              <span className="text-2xl font-black tracking-tight text-white">{name}</span>
            </Link>
            <p className="max-w-sm text-[0.95rem] leading-loose text-slate-300">
              دورات تدريبية واستشارات مهنية في التسويق والإعلام والعلامات التجارية
            </p>

            {socialLinks.length > 0 && (
              <div className="flex items-center gap-3 pt-1">
                {socialLinks.map((social) => (
                  <a
                    key={social.platform}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.platform}
                    className="footer-social"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* روابط سريعة */}
          <div className="flex flex-col gap-4 md:col-span-2">
            <h4 className="relative pb-3 text-base font-extrabold text-white after:absolute after:bottom-0 after:right-0 after:h-[3px] after:w-8 after:rounded-full after:bg-accent-500">
              روابط سريعة
            </h4>
            <ul className="flex flex-col gap-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* خدماتنا */}
          <div className="flex flex-col gap-4 md:col-span-3">
            <h4 className="relative pb-3 text-base font-extrabold text-white after:absolute after:bottom-0 after:right-0 after:h-[3px] after:w-8 after:rounded-full after:bg-accent-500">
              خدماتنا
            </h4>
            <ul className="flex flex-col gap-3">
              {serviceLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* تواصل */}
          <div className="flex flex-col gap-4 md:col-span-3">
            <h4 className="relative pb-3 text-base font-extrabold text-white after:absolute after:bottom-0 after:right-0 after:h-[3px] after:w-8 after:rounded-full after:bg-accent-500">
              تواصل معنا
            </h4>
            <ul className="flex flex-col gap-3">
              <li>
                <a href={`tel:${contactInfo.phone}`} className="footer-contact text-sm text-slate-200">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-500/20 text-accent-300">
                    <Phone size={16} />
                  </span>
                  <span dir="ltr">{contactInfo.phone}</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${contactInfo.email}`} className="footer-contact text-sm text-slate-200">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-500/20 text-accent-300">
                    <Mail size={16} />
                  </span>
                  <span className="break-all">{contactInfo.email}</span>
                </a>
              </li>
              <li className="footer-contact text-sm text-slate-200">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-500/20 text-accent-300">
                  <MapPin size={16} />
                </span>
                <span>{contactInfo.location}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* شريط رموز الملابس */}
        <div className="mj-footer-icons" aria-hidden="true">
          <Scissors size={20} />
          <Ruler size={20} />
          <Shirt size={22} />
          <Tag size={20} />
          <ShoppingBag size={20} />
        </div>

        {/* الشريط السفلي */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 md:flex-row">
          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} {name}. جميع الحقوق محفوظة.
          </p>
          <div className="flex items-center gap-5 text-sm text-slate-400">
            <Link href="/privacy-policy" className="link-slide hover:text-white">سياسة الخصوصية</Link>
            <span className="h-1 w-1 rounded-full bg-white/30" />
            <Link href="/terms-of-use" className="link-slide hover:text-white">شروط الاستخدام</Link>
          </div>
        </div>
      </div>

      {/* زر العودة للأعلى — في الكمبيوتر يقع أسفل زر واتساب (واتساب فوقه) وبنفس محور الأيقونتين */}
      <button
        type="button"
        aria-label="العودة للأعلى"
        aria-hidden={!showTop}
        tabIndex={showTop ? 0 : -1}
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          })
        }
        className={`fixed left-5 z-[300] flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-accent-600 to-accent-700 text-white shadow-[var(--shadow-accent)] transition-all duration-500 hover:-translate-y-1.5 hover:scale-110 active:scale-95 motion-reduce:transition-none print:hidden md:left-7 ${
          hasBuyBar ? 'bottom-[10.5rem] md:bottom-24 lg:bottom-6' : 'bottom-24 md:bottom-6'
        } ${showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>
    </footer>
    </>
  );
}

export { Footer };
