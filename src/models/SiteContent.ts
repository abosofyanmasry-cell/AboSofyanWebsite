import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// SiteContent — Singleton document (key: "main")
// يخزّن كل النصوص والصور القابلة للتعديل من لوحة المدير:
// الهيرو، السيرة المختصرة، بانر الدعوة للعمل، القسم الختامي، الخدمات.
// ============================================================

export interface ISiteContent extends Document {
  key: string;

  /**
   * إيميل المدرب المخصص للدردشة مع الطلاب — يختاره المدير الرئيسي فقط من
   * صفحة "المدراء". لو فاضي، يُستخدم المدير الرئيسي كافتراضي.
   */
  chatTrainerEmail?: string;

  header: {
    brandImage?: string;
    /** شعار بديل يظهر عند تفعيل الثيم الداكن (اختياري — لو فاضي يُستخدم brandImage نفسه) */
    brandImageDark?: string;
  };

  theme: {
    accentColor?: string;
    navyColor?: string;
    design?: 'modern' | 'classic';
  };

  quranWidget: {
    selectedAyahId?: string;
    showDurationMs?: number;
    intervalMs?: number;
    customAyat?: { id: string; text: string; surah: string; ayah: number }[];
  };

  hadithWidget: {
    selectedHadithId?: string;
    customHadith?: { id: string; text: string; narrator: string; source: string }[];
  };

  hero: {
    topBadge?: string;
    headline: string;
    accentLine?: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel?: string;
    secondaryCtaHref?: string;
    primaryImage: string;
    secondaryImage?: string;
  };

  /** خلفية الهيرو (مكتب ليلي بنفسجي) — تفعيل/إيقاف من لوحة المدير */
  heroBackground: {
    enabled: boolean;
  };

  aboutBio: {
    imageSrc: string;
    name: string;
    title: string;
    bio: string;
    ctaLabel: string;
    ctaHref: string;
  };

  ctaBanner: {
    heading: string;
    subheading: string;
    ctaLabel: string;
    ctaHref: string;
  };

  closingSection: {
    heading: string;
    highlightedText: string;
    subheading: string;
  };

  servicesSection: {
    title: string;
    description: string;
  };

  aboutPage: {
    photoSrc: string;
    name: string;
    title: string;
    bio: string;
    visionTitle: string;
    visionText: string;
    missionTitle: string;
    missionText: string;
  };

  consultationsHero: {
    headline: string;
    subheadline: string;
  };

  /**
   * نظام الخصومات الموسمية (مثل الجمعة البيضاء) — شريط ترويجي أعلى الهيدر + شارة
   * وخصم بنسبة مئوية على الدورات المختارة (courseIds) أثناء الفترة المحددة.
   * التواريخ تُخزَّن كنص ISO (UTC) ليتحدد وقت البداية/النهاية بدقة بغض النظر
   * عن توقيت الزائر.
   */
  promo: {
    enabled: boolean;
    name: string;
    color: string;
    startAt: string;
    endAt: string;
    discountPercent: number;
    courseIds: string[];
  };

  /**
   * الخصم الموسمي الخاص بالزوار غير المصريين (يُحسب على سعر الدولار) — منفصل تمامًا عن `promo`:
   * `promo` للمصريين فقط و`promoIntl` للأجانب فقط.
   */
  promoIntl: {
    enabled: boolean;
    name: string;
    color: string;
    startAt: string;
    endAt: string;
    discountPercent: number;
    courseIds: string[];
  };

  /** مناسبة الموقع (رمضان / عيد الفطر / عيد الأضحى) — زخارف خفيفة فوق الثيم أثناء الفترة المحددة */
  occasion: {
    enabled: boolean;
    type: string;
    startAt: string;
    endAt: string;
  };

  updatedAt: Date;
}

const SiteContentSchema = new Schema<ISiteContent>(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    chatTrainerEmail: { type: String, trim: true, lowercase: true },
    header: {
      brandImage: { type: String, default: '' },
      brandImageDark: { type: String, default: '' },
    },
    theme: {
      accentColor: { type: String, default: '' },
      navyColor: { type: String, default: '' },
      design: { type: String, enum: ['modern', 'classic'], default: 'modern' },
    },
    quranWidget: {
      selectedAyahId: { type: String, default: '' },
      showDurationMs: { type: Number, default: 15000 },
      intervalMs: { type: Number, default: 15 * 60 * 1000 },
      customAyat: {
        type: [
          {
            id: { type: String, required: true },
            text: { type: String, required: true },
            surah: { type: String, default: '' },
            ayah: { type: Number, default: 0 },
          },
        ],
        default: [],
      },
    },
    hadithWidget: {
      selectedHadithId: { type: String, default: '' },
      customHadith: {
        type: [
          {
            id: { type: String, required: true },
            text: { type: String, required: true },
            narrator: { type: String, default: '' },
            source: { type: String, default: '' },
          },
        ],
        default: [],
      },
    },
    hero: {
      topBadge: { type: String, default: '' },
      headline: { type: String, default: '' },
      accentLine: { type: String, default: '' },
      subheadline: { type: String, default: '' },
      primaryCtaLabel: { type: String, default: '' },
      primaryCtaHref: { type: String, default: '/courses' },
      secondaryCtaLabel: { type: String, default: '' },
      secondaryCtaHref: { type: String, default: '/consultations' },
      primaryImage: { type: String, default: '' },
      secondaryImage: { type: String, default: '' },
    },
    heroBackground: {
      enabled: { type: Boolean, default: true },
    },
    aboutBio: {
      imageSrc: { type: String, default: '' },
      name: { type: String, default: '' },
      title: { type: String, default: '' },
      bio: { type: String, default: '' },
      ctaLabel: { type: String, default: '' },
      ctaHref: { type: String, default: '/about' },
    },
    ctaBanner: {
      heading: { type: String, default: '' },
      subheading: { type: String, default: '' },
      ctaLabel: { type: String, default: '' },
      ctaHref: { type: String, default: '/contact' },
    },
    closingSection: {
      heading: { type: String, default: '' },
      highlightedText: { type: String, default: '' },
      subheading: { type: String, default: '' },
    },
    servicesSection: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
    },
    aboutPage: {
      photoSrc: { type: String, default: '' },
      name: { type: String, default: '' },
      title: { type: String, default: '' },
      bio: { type: String, default: '' },
      visionTitle: { type: String, default: '' },
      visionText: { type: String, default: '' },
      missionTitle: { type: String, default: '' },
      missionText: { type: String, default: '' },
    },
    consultationsHero: {
      headline: { type: String, default: '' },
      subheadline: { type: String, default: '' },
    },
    promo: {
      enabled: { type: Boolean, default: false },
      name: { type: String, default: '' },
      color: { type: String, default: '' },
      startAt: { type: String, default: '' },
      endAt: { type: String, default: '' },
      discountPercent: { type: Number, default: 0, min: 0, max: 99 },
      courseIds: { type: [String], default: [] },
    },
    promoIntl: {
      enabled: { type: Boolean, default: false },
      name: { type: String, default: '' },
      color: { type: String, default: '' },
      startAt: { type: String, default: '' },
      endAt: { type: String, default: '' },
      discountPercent: { type: Number, default: 0, min: 0, max: 99 },
      courseIds: { type: [String], default: [] },
    },
    occasion: {
      enabled: { type: Boolean, default: false },
      type: { type: String, default: 'ramadan' },
      startAt: { type: String, default: '' },
      endAt: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export const SiteContent =
  mongoose.models.SiteContent ?? mongoose.model<ISiteContent>('SiteContent', SiteContentSchema);
