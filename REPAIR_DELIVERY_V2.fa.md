# تکمیل فرایند تعمیرات — اقلام، سریال‌ها، چاپ و POD

نسخه پایه: project-repair-feedback.zip. قابلیت نظرسنجی و CRM قبلی حفظ شده است.

## راه‌اندازی
- از دیتابیس بکاپ بگیرید. در backend با Node سازگار با Prisma 7 و pnpm اجرا کنید: `pnpm install --frozen-lockfile`، `pnpm exec prisma generate`، `pnpm exec prisma migrate deploy` و `pnpm run build`. در frontend نصب و build معمول را اجرا کنید. Dockerfile موجود هنگام build کلاینت Prisma را تولید می‌کند. کلاینت تولیدشده داخل آرشیو قدیمی است و باید مجدداً تولید شود.
- Migration `20261202020000_repair_delivery_details` غیرمخرب است؛ `serialNumber` قبلی همان سریال روی دستگاه است، `companySerialNumber` اختیاری و `accessories` آرایه JSON با پیش‌فرض خالی است. داده‌های قبلی دست نمی‌خورند. هر قلم نام ۱ تا ۱۵۰ کاراکتر و تعداد صحیح ۱ تا ۹۹۹۹؛ حداکثر ۵۰ قلم.
- `REPAIR_POD_SECRET` را ترجیحاً با کلید تصادفی پایدار و مستقل تنظیم کنید؛ در صورت نبود از `JWT_SECRET` استفاده می‌شود. تغییر کلید، کدهای فعال را نامعتبر می‌کند؛ ارسال مجدد لازم است. Compose test/prod متغیر را پاس می‌دهد.
- PATCH `/api/v1/repairs/:id/intake` برای ویرایش سریال و اقلام تا پیش از نهایی شدن؛ POST `/api/v1/repairs/:id/pod/resend` برای ارسال مجدد در READY_FOR_DELIVERY. هر دو نیازمند update:repairs و scope موجودند. PATCH status هنگام DELIVERED به `podCode` شش رقمی نیاز دارد؛ در JSON و multipart پشتیبانی می‌شود.
- کد ۶ رقمی با crypto، HMAC وابسته به پرونده، اعتبار ۷ روز، ۵ تلاش هر کد، ۶۰ ثانیه فاصله ارسال، حداکثر ۵ ارسال در پنجره یک‌ساعته. ارسال مجدد کد قبلی را تغییر می‌دهد. کد در پاسخ API ارائه نمی‌شود. ثبت تأیید و تغییر وضعیت و دعوت بازخورد در یک تراکنش؛ قفل پرونده برای سریال‌سازی ارسال و تأیید؛ تلاش ناموفق بدون تغییر وضعیت commit می‌شود. برای تعمیرهای قدیمی که قبلاً READY بوده‌اند از ارسال مجدد استفاده کنید. اگر موبایل معتبر ایرانی مشتری ثبت نشده باشد انتقال به READY متوقف می‌شود تا شماره اصلاح شود. تحویل‌های تاریخی قبلی دست نمی‌خورند. کدها صرفاً در لاگ MOCK_SMS قابل مشاهده‌اند؛ لاگ را محدود کنید. Outbox/Retry پایدار و سرویس واقعی هنوز وجود ندارد.
- سه فرم مستقل چاپ مرورگر A4: پذیرش و تعمیر RPR-01، خلاصه اقدامات RPR-02، تاریخچه وضعیت همان پرونده RPR-03؛ امضای دستی مشتری و مسئول در هر سه. از گزینه Save as PDF مرورگر می‌توان فایل PDF گرفت. شماره فرم‌ها پیشنهادی هستند. تاریخچه به پرونده جاری مربوط است نه تمام پرونده‌های دستگاه. فرم‌ها عکس‌های مراحل را چاپ نمی‌کنند.

## تست
`cd backend && node --experimental-strip-types --test test/repair-pod-core.test.mjs test/repair-feedback-core.test.mjs` (۸ تست موفق)
`cd backend && node --test test/repair-pod-service.test.cjs` (۳ تست موفق با آداپتور DB شبیه‌سازی شده)
`cd frontend && node --test test-repair-print.cjs` (۱ تست موفق ساخت HTML و escaping)
۱۶ فایل TS/TSX بررسی نحوی موفق. تست live: `node test/repair-pod-live.mjs` در backend با API_URL، ADMIN_ACCESS_TOKEN، TEST_REPAIR_ID (پرونده QC آزمایشی، شماره معتبر)، CONFIRM_TEST_ONLY=yes؛ کد را از لاگ وارد کنید. این تست داده آزمایشی را تغییر می‌دهد. اجرای PostgreSQL، migration واقعی، build/typecheck کامل، تست HTTP واقعی و بررسی بصری چاپ در مرورگر در محیط فعلی انجام نشد؛ وابستگی‌ها و سرویس DB در دسترس نبودند.
