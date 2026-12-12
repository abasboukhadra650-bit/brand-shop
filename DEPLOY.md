# النشر على Netlify (المرحلة 6)

## 0. ترتيب SQL فـ Supabase (SQL Editor) — بنفس الترتيب
`sql/01_schema.sql` ← `05_patch_logs_and_staff_rls.sql` ← `06_cod_and_returns.sql` ← `07_employee_files.sql` ← `08_security_fix.sql`
(فـ 08 بدّل `YOUR_EMAIL` و`YOUR NAME` قبل ما تشغلو. هو كيصايب ليك الأدمين.)

## 1. Supabase
1. Authentication ← Users ← **Add user** ← Create new user (البريد + كلمة السر، فعّل Auto Confirm).
   *(دير هادي قبل ما تشغل 08 باش الأدمين يتحيّد.)*
2. **مهم جداً:** Authentication ← Sign In / Providers ← طفّي **Allow new users to sign up**.
3. Project Settings ← API: نسخ `Project URL`، `anon key`، و`service_role key`.

## 2. جرب محلياً (اختياري)
```
npm install
cp .env.example .env.local     # عمر القيم
npm run dev
```

## 3. ارفع الكود لـ GitHub
```
git init
git add .
git commit -m "first version"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```
(الملف `.env.local` ما كيتصيفطش، `.gitignore` كيحميه.)

## 4. Netlify
1. Add new site ← Import an existing project ← GitHub ← اختار المستودع.
2. الإعدادات كتقراها من `netlify.toml` (Build command: `npm run build`، Node 20، plugin ديال Next.js). ما تبدل والو.
3. قبل أول Deploy: Site configuration ← Environment variables ← زيد:

| المتغير | القيمة |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (سري، ما كيتحط كي `NEXT_PUBLIC`) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | pk_... |
| `STRIPE_SECRET_KEY` | sk_... |
| `STRIPE_WEBHOOK_SECRET` | whsec_... (كتجيبو فالخطوة 5) |
| `NEXT_PUBLIC_SITE_URL` | `https://اسم-موقعك.netlify.app` أو الدومين ديالك، بلا `/` فالأخير |

4. Deploy. أي تبديل فمتغير `NEXT_PUBLIC_*` خاصو **Deploy جديد** (Deploys ← Trigger deploy ← Clear cache and deploy).

## 5. Stripe webhook
1. Stripe ← Developers ← Webhooks ← Add endpoint.
2. URL: `https://موقعك/api/stripe/webhook`، الحدث: `checkout.session.completed`.
3. انسخ Signing secret وحطو فـ `STRIPE_WEBHOOK_SECRET` فـ Netlify، ومن بعد Deploy جديد.
4. للتجربة استعمل بطاقة `4242 4242 4242 4242` (أي تاريخ مستقبلي، أي CVC).
5. باش تخدم بفلوس حقيقية: فعّل حساب Stripe وبدّل المفاتيح (pk/sk) والـ webhook لنسخة **Live**.
6. العملة فـ Settings خاصها تكون مدعومة فحساب Stripe ديالك (EUR، USD...). والدفع عند الاستلام ما كيحتاج Stripe.

## 6. الدومين
Domain management ← Add a domain. شهادة HTTPS أوتوماتيكية. (كاميرا السكانر كتخدم غير على HTTPS.) من بعد بدّل `NEXT_PUBLIC_SITE_URL` وأعد النشر، وبدّل رابط الـ webhook فـ Stripe.

## 7. أول إعداد
1. دخل من `/login` بحساب الأدمين.
2. `/admin/settings`: الاسم، اللوغو، الموقع، الروابط، الشحن، السياسات.
3. `/admin/products`: زيد المنتجات والمقاسات والباركودات.
4. `/admin/staff`: صايب حسابات الموظفين.

## 8. اختبار قبل الإطلاق
- [ ] طلب بالبطاقة (4242) ← كيطلع reference_code، الستوك نقص، الطلب فـ `/admin/orders`
- [ ] طلب COD ← `cod_pending`، وبعد `delivered` كيولي `paid_cod`
- [ ] كود ترويجي صحيح ومنتهي
- [ ] مقاس ستوكو 0 كيبان Sold Out
- [ ] بيع POS بالسكانر والكاميرا ← وصلين مطبوعين
- [ ] `/staff/fulfillment`: التحقق بالسكانر ثم packed ← shipped ← delivered
- [ ] Cancel ← الستوك رجع
- [ ] موظف يحاول يفتح `/admin` ← كيتمنع
- [ ] موظف معطّل ما يقدر يدخل
- [ ] الأيقونات والخريطة والسياسات كتبان فالموقع

## 9. الأمان
- `SUPABASE_SERVICE_ROLE_KEY` و`STRIPE_SECRET_KEY` ما كيتحطو فالكود ولا GitHub، غير فـ Netlify.
- خلي Sign-ups مطفية فـ Supabase.
- فعّل Backups فـ Supabase وبدل كلمات السر الافتراضية.
- الدفع عند الاستلام: راقب الطلبات الوهمية، وإلا كثرو زيد CAPTCHA.
