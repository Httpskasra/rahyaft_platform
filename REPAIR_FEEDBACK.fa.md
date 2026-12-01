# بازخورد مشتری تعمیرات

## جریان
- REGISTERED: پیام ثبت پرونده؛ READY_FOR_DELIVERY: آماده تحویل؛ DELIVERED: لینک ثبت نظر. CLOSED پیام اضافه ندارد.
- پیامک فعلاً فقط در لاگ Nest با نام `RepairSmsMock` و `MOCK_SMS` نوشته می‌شود، نه ارسال واقعی. موبایل ایران نرمال‌سازی می‌شود و شماره نامعتبر یا خالی با هشدار رد می‌شود. لینک و شماره موبایل در لاگ حساس هستند؛ دسترسی را محدود کنید.
- لینک ۶۴ کاراکتر هگز از ۳۲ بایت تصادفی است، نه ID. فقط هش SHA-256 در جدول جدید نگهداری می‌شود. اعتبار ۳۰ روز، یک پاسخ برای هر تعمیر، امتیاز اجباری ۱–۵، متن اختیاری تا ۲۰۰۰ کاراکتر.
- ثبت پاسخ و فعالیت NOTE در CRM در یک تراکنش انجام می‌شود. رویداد customer.activity.created پس از commit به سیستم تحلیل موجود ارسال می‌شود (best effort).
- صفحه عمومی `/feedback/<token>` بدون ورود؛ API عمومی GET/POST `/api/v1/repair-feedback/public/<token>`؛ فهرست مدیریتی `/dashboard/repairs/feedback` با فیلتر امتیاز و صفحه‌بندی. مجوز read:repairs موجود و محدودیت SELF (تکنسین پرونده) رعایت می‌شود؛ سایر scope ها مطابق منطق فعلی تعمیرات هستند. تایم‌لاین CRM از مجوز مشتریان موجود استفاده می‌کند.
- داده قدیمی به صورت خودکار پیام یا لینک دریافت نمی‌کند؛ فقط تغییر وضعیت جدید. نظرات زیر ۳ با نشان رضایت پایین مشخص می‌شوند؛ متن برای شکایت و پیشنهاد نیز قابل استفاده است.

## نصب و اجرا
از دیتابیس نسخه پشتیبان بگیرید. `FRONTEND_URL` باید origin عمومی فرانت باشد، برای مثال `https://www.httpskasra.ir`. تنظیم `NEXT_PUBLIC_API_URL` فعلی حفظ شود. در backend:

```bash
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm exec prisma migrate deploy
pnpm run build
pnpm exec jest --runInBand feedback.service.spec.ts
node --experimental-strip-types --test test/repair-feedback-core.test.mjs
```

در frontend: `pnpm install --frozen-lockfile` و `pnpm run build`. Dockerfile فعلی Prisma را generate می‌کند و سرویس migration در compose تولید موجود است. فایل‌های generated موجود در ZIP عمداً دستی تغییر نکرده‌اند؛ generate لازم است. API از SQL پارامتری با Prisma برای جدول جدید استفاده می‌کند.

## تست واقعی روی محیط آزمایشی
۱. مشتری آزمایشی با موبایل معتبر بسازید. پرونده جدید ثبت کنید؛ لاگ پیام اول را بررسی کنید.
۲. وضعیت را از REGISTERED به WAITING_REVIEW، IN_REPAIR، QC، READY_FOR_DELIVERY و DELIVERED تغییر دهید. لاگ پیام آماده و لینک را بررسی کنید. (با مجوز مدیر دارای دسترسی گسترده.)
۳. لینک را در مرورگر ناشناس باز کنید؛ صفحه باید بدون login نمایش داده شود. برای تست اتوماتیک API، قبل از ارسال فرم از متغیرهای زیر استفاده کنید:

```bash
CONFIRM_TEST_ONLY=yes API_URL=http://localhost:3000/api/v1 FEEDBACK_TOKEN=<token> ADMIN_ACCESS_TOKEN=<jwt> TEST_REPAIR_ID=<repair-uuid> TEST_CUSTOMER_ID=<customer-uuid> node test/repair-feedback-live.mjs
```

۴. فهرست نظرات و پروفایل مشتری را بررسی کنید، سپس CLOSED کنید و مطمئن شوید پیام اضافی ثبت نشده است. با حساب SELF، فقط بازخورد پرونده‌های اختصاص‌یافته باید دیده شود. برای لینک منقضی در DB آزمایشی تاریخ انقضا را عقب ببرید؛ GET باید 410 بدهد.

## گزارش تست و محدودیت
چهار تست مستقل Node پاس شدند؛ syntax transpile فایل‌های تغییرکرده بدون خطا. نصب pnpm/dependencies در محیط تحویل به دلیل DNS/عدم دسترسی registry ممکن نبود؛ PostgreSQL، Nest/Next build، Jest، تست زنده و مرورگر اجرا نشده‌اند. لاگ پیام پس از commit نوشته می‌شود و mock فاقد outbox/retry پایدار است؛ اگر فرایند دقیقاً بعد از commit متوقف شود، پیام لاگ ممکن است از دست برود. هنگام اتصال پنل واقعی، outbox پایدار، retry، idempotency ارائه‌دهنده، سیاست نگهداری لاگ و محدودسازی درخواست پشت reverse proxy باید تکمیل و تست شوند. در صورت نبود شماره معتبر پیام ارسال نمی‌شود؛ قابلیت ارسال مجدد لینک در این نسخه وجود ندارد.
