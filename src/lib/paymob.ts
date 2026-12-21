// ============================================================
// Paymob (Egypt) helpers — Intention API + Unified Checkout + HMAC
// يُستخدم على السيرفر فقط (المفاتيح السرية لا تصل للمتصفح أبدًا).
// ============================================================

import crypto from 'crypto';

const PAYMOB_BASE_URL = process.env.PAYMOB_BASE_URL || 'https://accept.paymob.com';

export function isPaymobConfigured(): boolean {
  return !!(
    process.env.PAYMOB_SECRET_KEY &&
    process.env.PAYMOB_PUBLIC_KEY &&
    process.env.PAYMOB_HMAC_SECRET &&
    process.env.PAYMOB_WALLET_INTEGRATION_ID
  );
}

/**
 * يحوّل رقم الهاتف إلى صيغة مصرية صحيحة (01XXXXXXXXX) أو يرجّع بديلًا صالحًا.
 * Paymob يرفض القيم غير الصالحة (مثل NA) في بيانات الفوترة فتظهر رسالة "Phone is not valid".
 * البديل يمكن ضبطه من PAYMOB_DEFAULT_PHONE (هذا رقم فوترة فقط، رقم المحفظة يكتبه الطالب في صفحة الدفع).
 */
export function normalizeEgyptPhone(raw?: string | null): string {
  const fallback = process.env.PAYMOB_DEFAULT_PHONE || '01000000000';
  if (!raw) return fallback;
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('0020')) d = d.slice(4);
  else if (d.startsWith('20') && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return /^01[0125]\d{8}$/.test(d) ? d : fallback;
}

export interface PaymobIntentionInput {
  amountCents: number;
  /** مرجع فريد من عندنا — يرجع في الـ callback كـ merchant_order_id */
  reference: string;
  items: { name: string; amountCents: number; quantity: number }[];
  billing: { firstName: string; lastName: string; email: string; phone: string };
  redirectionUrl: string;
}

export interface PaymobIntentionResult {
  intentionId: string;
  paymobOrderId?: number;
  clientSecret: string;
  checkoutUrl: string;
}

/** ينشئ Intention لدفع عبر المحافظ الإلكترونية (فودافون كاش، اتصالات كاش، أورنج، WE) ويرجع رابط صفحة الدفع. */
export async function createWalletIntention(input: PaymobIntentionInput): Promise<PaymobIntentionResult> {
  const secretKey = process.env.PAYMOB_SECRET_KEY!;
  const publicKey = process.env.PAYMOB_PUBLIC_KEY!;
  const integrationId = Number(process.env.PAYMOB_WALLET_INTEGRATION_ID);

  const res = await fetch(`${PAYMOB_BASE_URL}/v1/intention/`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amountCents,
      currency: 'EGP',
      payment_methods: [integrationId],
      items: input.items.map((i) => ({
        name: i.name.slice(0, 50),
        amount: i.amountCents,
        description: i.name.slice(0, 100),
        quantity: i.quantity,
      })),
      billing_data: {
        first_name: input.billing.firstName || 'NA',
        last_name: input.billing.lastName || 'NA',
        email: input.billing.email,
        phone_number: normalizeEgyptPhone(input.billing.phone),
      },
      special_reference: input.reference,
      redirection_url: input.redirectionUrl,
    }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Paymob intention failed (${res.status}): ${text.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    id?: string | number;
    client_secret?: string;
    intention_order_id?: number;
  };

  if (!data.client_secret) throw new Error('Paymob intention response missing client_secret');

  return {
    intentionId: String(data.id ?? ''),
    paymobOrderId: data.intention_order_id,
    clientSecret: data.client_secret,
    checkoutUrl: `${PAYMOB_BASE_URL}/unifiedcheckout/?publicKey=${encodeURIComponent(
      publicKey
    )}&clientSecret=${encodeURIComponent(data.client_secret)}`,
  };
}

// ─── HMAC (Transaction Processed Callback) ──────────────────

/** الكائن الذي يصل في body.obj من Paymob (الحقول التي نحتاجها فقط). */
export interface PaymobTransactionObj {
  id: number;
  pending: boolean;
  success: boolean;
  amount_cents: number;
  currency: string;
  created_at: string;
  error_occured: boolean;
  has_parent_transaction: boolean;
  integration_id: number;
  is_3d_secure: boolean;
  is_auth: boolean;
  is_capture: boolean;
  is_refunded: boolean;
  is_standalone_payment: boolean;
  is_voided: boolean;
  owner: number;
  order: { id: number; merchant_order_id?: string | null };
  source_data?: { pan?: string; sub_type?: string; type?: string };
}

/** يبني النص المُوقَّع بالترتيب الأبجدي الموثّق من Paymob (20 حقل). */
function buildHmacString(o: PaymobTransactionObj): string {
  return [
    o.amount_cents,
    o.created_at,
    o.currency,
    o.error_occured,
    o.has_parent_transaction,
    o.id,
    o.integration_id,
    o.is_3d_secure,
    o.is_auth,
    o.is_capture,
    o.is_refunded,
    o.is_standalone_payment,
    o.is_voided,
    o.order?.id,
    o.owner,
    o.pending,
    o.source_data?.pan,
    o.source_data?.sub_type,
    o.source_data?.type,
    o.success,
  ]
    .map((v) => (v === undefined || v === null ? '' : String(v)))
    .join('');
}

export function verifyPaymobHmac(obj: PaymobTransactionObj, receivedHmac: string | null): boolean {
  const secret = process.env.PAYMOB_HMAC_SECRET;
  if (!secret || !receivedHmac) return false;

  const expected = crypto.createHmac('sha512', secret).update(buildHmacString(obj)).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(receivedHmac.toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
