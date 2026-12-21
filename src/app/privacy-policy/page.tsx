// ============================================================
// Privacy Policy Page — Arabic content in glass card container
// ============================================================

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'سياسة الخصوصية',
  description: 'سياسة الخصوصية وشروط استخدام البيانات الشخصية في موقع أبو سفيان',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="section py-12">
      <div className="container max-w-3xl mx-auto">
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 md:p-10">
          <h1 className="text-3xl font-bold text-text-primary mb-2">سياسة الخصوصية</h1>
          <p className="text-sm text-text-muted mb-8">آخر تحديث: يناير ٢٠٢٦</p>

          <div className="space-y-6 text-text-secondary leading-relaxed">
            {/* Introduction */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">مقدمة</h2>
              <p>
                نحن في موقع أبو سفيان نلتزم بحماية خصوصية زوارنا ومستخدمينا. توضح سياسة الخصوصية هذه
                كيفية جمع واستخدام وحماية المعلومات الشخصية التي تقدمها عند استخدام موقعنا وخدماتنا.
              </p>
            </section>

            {/* Data Collection */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">المعلومات التي نجمعها</h2>
              <p className="mb-2">قد نجمع الأنواع التالية من المعلومات:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li><strong className="text-text-primary">معلومات الحساب:</strong> الاسم الكامل، البريد الإلكتروني، رقم الهاتف، كلمة المرور (مشفرة)</li>
                <li><strong className="text-text-primary">معلومات الدورة:</strong> الدورات المسجلة فيها، تقدمك في الدورة، التقييمات والمراجعات</li>
                <li><strong className="text-text-primary">معلومات التواصل:</strong> الرسائل التي ترسلها عبر نموذج الاتصال، الاستفسارات</li>
                <li><strong className="text-text-primary">معلومات تقنية:</strong> عنوان IP، نوع المتصفح، نظام التشغيل، الصفحات التي تزورها</li>
              </ul>
            </section>

            {/* Usage of Information */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">كيف نستخدم معلوماتك</h2>
              <p className="mb-2">نستخدم المعلومات التي نجمعها للأغراض التالية:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li>تقديم خدماتنا ودوراتنا التدريبية لك</li>
                <li>تحسين وتطوير موقعنا وخدماتنا</li>
                <li>التواصل معك بشأن استفساراتك وحجوزاتك</li>
                <li>إرسال النشرات البريدية والعروض (بموافقتك)</li>
                <li>تخصيص تجربتك على الموقع</li>
                <li>الامتثال للالتزامات القانونية</li>
              </ul>
            </section>

            {/* Cookies */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">ملفات تعريف الارتباط (Cookies)</h2>
              <p>
                نستخدم ملفات تعريف الارتباط لتحسين تجربتك على موقعنا. تساعدنا هذه الملفات في تذكر
                تفضيلاتك وفهم كيفية استخدامك للموقع. يمكنك التحكم في إعدادات ملفات تعريف الارتباط
                من خلال متصفحك في أي وقت.
              </p>
            </section>

            {/* Third-party Sharing */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">مشاركة المعلومات مع أطراف ثالثة</h2>
              <p className="mb-2">لا نبيع معلوماتك الشخصية لأطراف ثالثة. قد نشارك معلوماتك في الحالات التالية:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li>مع مقدمي الخدمات الذين يساعدوننا في تشغيل موقعنا (مثل استضافة المواقع)</li>
                <li>عندما يكون ذلك مطلوباً بموجب القانون</li>
                <li>لحماية حقوقنا أو ممتلكاتنا أو سلامتنا</li>
                <li>بموافقتك الصريحة</li>
              </ul>
            </section>

            {/* User Rights */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">حقوقك</h2>
              <p className="mb-2">لديك الحق في:</p>
              <ul className="list-disc pr-5 space-y-1">
                <li><strong className="text-text-primary">الوصول:</strong> طلب نسخة من المعلومات الشخصية التي نحتفظ بها عنك</li>
                <li><strong className="text-text-primary">التصحيح:</strong> طلب تصحيح أي معلومات غير دقيقة</li>
                <li><strong className="text-text-primary">الحذف:</strong> طلب حذف معلوماتك الشخصية (مع مراعاة الالتزامات القانونية)</li>
                <li><strong className="text-text-primary">الاعتراض:</strong> الاعتراض على معالجة معلوماتك لأغراض التسويق</li>
                <li><strong className="text-text-primary">سحب الموافقة:</strong> سحب موافقتك على معالجة بياناتك في أي وقت</li>
              </ul>
            </section>

            {/* Data Security */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">أمن البيانات</h2>
              <p>
                نتخذ إجراءات أمنية مناسبة لحماية معلوماتك الشخصية من الوصول غير المصرح به أو التعديل
                أو الإفشاء أو الإتلاف. تشمل هذه الإجراءات التشفير وجدران الحماية وإجراءات التحكم في
                الوصول.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">الاتصال بنا</h2>
              <p>
                إذا كانت لديك أي أسئلة أو استفسارات حول سياسة الخصوصية هذه، يرجى التواصل معنا عبر:
              </p>
              <ul className="list-disc pr-5 space-y-1 mt-2">
                <li>البريد الإلكتروني: abosofyanmasry@gmail.com</li>
                <li>واتساب: +201080044424</li>
                <li>القاهرة، مصر</li>
              </ul>
            </section>

            {/* Updates */}
            <section>
              <h2 className="text-xl font-semibold text-text-primary mb-3">التحديثات على سياسة الخصوصية</h2>
              <p>
                قد نقوم بتحديث سياسة الخصوصية هذه من وقت لآخر. سنقوم بإخطارك بأي تغييرات جوهرية عن
                طريق نشر السياسة الجديدة على هذه الصفحة. ننصحك بمراجعة هذه الصفحة بشكل دوري.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
