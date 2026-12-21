# إعداد الدفع بالمحافظ الإلكترونية (Paymob)

## 1) من لوحة Paymob
1. Developers → Payment Integrations → أنشئ Integration من نوع **Mobile Wallet** (عملة EGP). Integration واحد يغطي فودافون كاش + اتصالات كاش + أورنج + WE.
2. افتح الـ Integration وضع في **Transaction processed callback**:
   `https://دومينك/api/paymob/webhook`
3. انسخ: Secret Key، Public Key (Developers → API Keys)، و HMAC Secret (Settings → Security).

## 2) متغيرات البيئة (محليًا وعلى Vercel)
PAYMOB_SECRET_KEY, PAYMOB_PUBLIC_KEY, PAYMOB_HMAC_SECRET,
PAYMOB_WALLET_INTEGRATION_ID, NEXT_PUBLIC_PAYMOB_WALLETS_ENABLED=true
(+ NEXT_PUBLIC_SITE_URL = دومين الموقع الفعلي، لأنه يُستخدم كرابط رجوع بعد الدفع)

## 3) الاختبار
استخدم مفاتيح Test أولاً، ثم بدّل إلى Live مع Integration من نوع Live.
تأكد أن الـ Secret Key والـ Integration من نفس البيئة (Test أو Live).
