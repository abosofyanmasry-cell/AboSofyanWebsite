// ============================================================
// Terms of Use Page — Arabic content in glass card container
// ============================================================

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'شروط الاستخدام',
  description: 'شروط وأحكام استخدام موقع أبو سفيان للدورات التدريبية والاستشارات',
};

export default function TermsOfUsePage() {
  return (
    <main className="section py-12">
      <div className="container max-w-3xl mx-auto">
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 md:p-10">
          <h1 className="text-3xl font-bold text-text-primary mb-2">شروط الاستخدام</h1>
          <p className="text-sm text-text-muted mb-8">آخر تحديث: يناير ٢٠٢٦</p>

          <div className="space-y-6 text-text-secondary leading-relaxed">
            {/* Acceptance */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">القبول بالشروط</h2>
              <p>
                باستخدامك لموقع أبو سفيان، فإنك توافق على الالتزام بشروط الاستخدام هذه. إذا كنت لا
                توافق على أي جزء من هذه الشروط، يرجى عدم استخدام الموقع أو الخدمات.
              </p>
            </section>

            {/* Course Access */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">الوصول إلى الدورات والتسجيل</h2>
              <p className="mb-2">عند تسجيلك في دورة تدريبية على موقعنا:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li>تحصل على وصول فردي إلى محتوى الدورة للاستخدام الشخصي فقط</li>
                <li>لا يسمح بمشاركة حسابك أو بيانات الدخول مع أي شخص آخر</li>
                <li>الوصول إلى الدورة يكون لمدة غير محدودة ما لم ينص على خلاف ذلك</li>
                <li>نحتفظ بالحق في تحديث أو تعديل محتوى الدورة في أي وقت</li>
              </ul>
            </section>

            {/* Refund Policy */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">سياسة الإلغاء والاسترداد</h2>
              <p className="mb-2">نظراً لطبيعة المنتج الرقمي:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li>لا يمكن استرداد المبلغ المدفوع بعد الوصول إلى محتوى الدورة</li>
                <li>في حالة وجود مشكلة تقنية تمنع الوصول إلى الدورة، يرجى التواصل معنا خلال ٧ أيام</li>
                <li>يتم التعامل مع حالات الإلغاء للاستشارات بشكل فردي</li>
                <li>للاستفسارات المتعلقة بالاسترداد، يرجى التواصل عبر واتساب أو البريد الإلكتروني</li>
              </ul>
            </section>

            {/* Intellectual Property */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">حقوق الملكية الفكرية</h2>
              <p className="mb-2">
                جميع محتويات الموقع بما في ذلك الدورات، المواد التعليمية، النصوص، الصور، الفيديوهات،
                والعلامات التجارية هي ملك لأبو سفيان ومحمية بموجب قوانين الملكية الفكرية.
              </p>
              <ul className="list-disc pr-5 space-y-1">
                <li>لا يسمح بنسخ أو توزيع أو إعادة بيع محتوى الدورات دون إذن كتابي</li>
                <li>لا يسمح بتسجيل أو تصوير محتوى الدورات لإعادة نشره</li>
                <li>العلامات التجارية والشعارات المستخدمة في الموقع هي ملك لأصحابها</li>
              </ul>
            </section>

            {/* Prohibited Uses */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">الاستخدامات المحظورة</h2>
              <p className="mb-2">يمنع استخدام الموقع أو الخدمات للأغراض التالية:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li>أي نشاط غير قانوني أو مخالف للقوانين المعمول بها</li>
                <li>انتحال شخصية أي شخص أو كيان</li>
                <li>محاولة اختراق أمن الموقع أو الوصول غير المصرح به</li>
                <li>نشر محتوى مسيء أو تشهيري أو تمييزي</li>
                <li>استخدام الموقع لإرسال بريد عشوائي أو رسائل غير مرغوب فيها</li>
              </ul>
            </section>

            {/* Limitation of Liability */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">حدود المسؤولية</h2>
              <p>
                يقدم الموقع والدورات &quot;كما هي&quot; دون أي ضمانات صريحة أو ضمنية. لا نضمن أن الموقع سيكون
                خالياً من الأخطاء أو متاحاً بشكل مستمر. في أي حال من الأحوال، لا نتحمل مسؤولية أي
                أضرار غير مباشرة أو تبعية ناتجة عن استخدامك للموقع أو الخدمات.
              </p>
            </section>

            {/* Governing Law */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">القانون الواجب التطبيق</h2>
              <p>
                تخضع هذه الشروط وأي نزاعات تنشأ عنها للقوانين العربية المصریة. في حالة وجود أي نزاع،
                يتم حله وديًا أولاً، وفي حالة عدم التوصل إلى حل، يتم اللجوء إلى القضاء المختص.
              </p>
            </section>

            {/* Modifications */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">تعديل الشروط</h2>
              <p>
                نحتفظ بالحق في تعديل شروط الاستخدام هذه في أي وقت. سيتم إخطار المستخدمين المسجلين
                بالتغييرات الجوهرية عبر البريد الإلكتروني. استمرار استخدامك للموقع بعد التعديلات
                يعني موافقتك على الشروط المعدلة.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">الاتصال بنا</h2>
              <p>
                للاستفسارات المتعلقة بشروط الاستخدام، يرجى التواصل عبر:
              </p>
              <ul className="list-disc pr-5 space-y-1 mt-2">
                <li>البريد الإلكتروني: abosofyanmasry@gmail.com</li>
                <li>واتساب: +201080044424</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
