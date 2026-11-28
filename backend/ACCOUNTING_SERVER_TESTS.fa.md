# راهنمای تست سروری بک‌اند حسابداری شایگان

این ماژول هر ۱۹ متد خواندنی صفحه‌های ۵۷ و ۵۸ و هر ۱۰ متد نوشتنی یکتای صفحه ۵۹ راهنمای شایگان (بازنگری ۲۷) را پوشش می‌دهد. تمام فراخوانی‌های شایگان `POST` هستند و بدنه `Config` در بک‌اند ساخته می‌شود؛ رمزهای SQL و شایگان هرگز از API فرانت دریافت یا در catalog/status نمایش داده نمی‌شوند.

## ۱. تنظیم سرور

متغیرهای زیر را در env سرور مقداردهی کنید:

```dotenv
SHAYGAN_API_BASE_URL=http://SHAYGAN_WEB_SERVICE_HOST
SHAYGAN_CONNECTION_MODE=local
SHAYGAN_SQL_SERVER=SQL_HOST\INSTANCE
SHAYGAN_SQL_USER=...
SHAYGAN_SQL_PASSWORD=...
SHAYGAN_DATABASE_NAME=CY000401
SHAYGAN_AUTH_USER=...
SHAYGAN_AUTH_PASSWORD=...
SHAYGAN_ALLOW_ROW_SECURITY=false
SHAYGAN_LEVEL=0
SHAYGAN_LANGUAGE=3
SHAYGAN_TIMEOUT_MS=15000
SHAYGAN_WRITES_ENABLED=false
```

`SHAYGAN_API_BASE_URL` آدرس HTTP وب‌سرویس است و `SHAYGAN_SQL_SERVER` آدرس SQL Server؛ این دو یکی نیستند. تست قبلی مخزن روی `http://192.168.1.185/api/Account/GetStatement` پاسخ 404 گرفته است، پس نصب/virtual-directory واقعی وب‌سرویس در IIS باید بررسی شود. اگر وب‌سرویس زیر یک virtual directory نصب است، همان مسیر را در base URL بگذارید، مثلاً `http://192.168.1.185/ShayganWebService`.

در حالت نصب محلی، `SHAYGAN_CONNECTION_MODE=local` است و Server/Database الزامی‌اند؛ SQL credentials و Auth credentials مطابق تنظیم واقعی حسابگر می‌توانند مقدار داشته باشند یا در حالت بدون احراز خالی باشند. برای سرویس مرکزی شایگان، `SHAYGAN_CONNECTION_MODE=remote` بگذارید؛ در این حالت Auth user/password الزامی‌اند و طبق صفحه ۱۰ سایر تنظیمات اتصال می‌توانند نادیده گرفته شوند.

پس از deploy، migration به‌صورت خودکار با سرویس `migrate` اجرا می‌شود. برای نقش تست این مجوزها لازم است:

```json
{ "action": "read",  "resource": "accounting", "scope": "ORG_WIDE" }
{ "action": "post",  "resource": "accounting", "scope": "ORG_WIDE" }
{ "action": "audit", "resource": "accounting", "scope": "ORG_WIDE" }
```

برای تست خواندنی فقط مجوز `read` کافی است. superadmin هنگام startup مجوزهای جدید catalog را خودکار دریافت می‌کند.

## ۲. تست‌های build و unit در image بک‌اند

```bash
cd backend
pnpm exec prisma generate
pnpm test -- --runInBand accounting.service.spec.ts
pnpm run build
```

این تست‌ها inventory کامل ۲۹ endpoint، ساخت دقیق `Config/Domain`، pagination، تبدیل خطای شایگان، قفل پیش‌فرض نوشتن، audit و idempotency را کنترل می‌کنند.

## ۳. probe خواندنی روی سرور

توکن کاربری دارای مجوز `accounting:read` را بردارید و از پوشه `backend` اجرا کنید:

### PowerShell

```powershell
$env:ACCOUNTING_TEST_API_URL='https://YOUR_DOMAIN/api/v1'
$env:ACCOUNTING_TEST_ACCESS_TOKEN='YOUR_BEARER_TOKEN'
$env:ACCOUNTING_TEST_DOMAINS_FILE='test/accounting-server.domains.example.json'
pnpm test:accounting:server
```

### Linux shell

```bash
export ACCOUNTING_TEST_API_URL='https://YOUR_DOMAIN/api/v1'
export ACCOUNTING_TEST_ACCESS_TOKEN='YOUR_BEARER_TOKEN'
export ACCOUNTING_TEST_DOMAINS_FILE='test/accounting-server.domains.example.json'
pnpm test:accounting:server
```

اسکریپت هر ۱۹ گزارش را با حداکثر ۲ ردیف صدا می‌زند و در `backend/output/accounting-server-*.json` گزارش sanitized می‌سازد. مقادیر مالی و توکن در گزارش ذخیره نمی‌شوند؛ فقط status، زمان، تعداد نتیجه، کلیدهای نمونه و request ID ثبت می‌شوند. همان فایل را برای بررسی بفرستید.

اگر بازه تاریخ مناسب دیتابیس شما با نمونه فرق دارد، فقط فایل domain را کپی و تاریخ‌های ۸ رقمی بدون `/` یا `-` را اصلاح کنید. طبق مستند، تاریخ می‌تواند شمسی یا میلادی باشد.

## ۴. تست نوشتن - فقط بعد از سبز شدن همه readها

نوشتن عمداً در تست خودکار انجام نمی‌شود. بعد از تأیید readها:

1. از دیتابیس تست/شرکت آزمایشی استفاده کنید.
2. `SHAYGAN_WRITES_ENABLED=true` را روی بک‌اند تنظیم و سرویس را restart کنید.
3. یک operation و payload کم‌خطر را با تأیید حسابدار انتخاب کنید.
4. درخواست را با `Idempotency-Key` یکتا بفرستید. تکرار همان key و همان payload، پاسخ ذخیره‌شده را برمی‌گرداند و دوباره در شایگان ثبت نمی‌کند.

نمونه ساخت حساب آزمایشی (فیلدهای واقعی باید با مدل صفحه‌های ۷۷ تا ۸۰ مستند و سیاست حسابداری شما تطبیق داده شوند):

```bash
curl -X POST 'https://YOUR_DOMAIN/api/v1/accounting/commands/accounts' \
  -H 'Authorization: Bearer YOUR_BEARER_TOKEN' \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: accounting-test-account-0001' \
  --data '{"items":[{"UpdateKind":0,"AccountNumber":"TEST-0001","AccountName":"API TEST"}]}'
```

پس از تست نوشتن، `SHAYGAN_WRITES_ENABLED` را دوباره `false` کنید. وضعیت هر posting از `GET /api/v1/accounting/operations` و جزئیات آن از `GET /api/v1/accounting/operations/:id` قابل پیگیری است.

## قرارداد API محصول

- `GET /accounting/catalog`: inventory مستند و mapping operation به endpoint شایگان
- `GET /accounting/status`: آمادگی تنظیمات بدون افشای secret
- `POST /accounting/reports/:operation`: گزارش‌های read-only با بدنه `{ domain, rowStart, rowCount }`
- `POST /accounting/commands/:operation`: عملیات مالی با بدنه `{ items }` و header اجباری `Idempotency-Key`
- `GET /accounting/operations`: audit list عملیات نوشتنی
- `GET /accounting/operations/:id`: نتیجه یا خطای یک عملیات

`UpdateKind` دقیقاً مطابق مستند است: `0` ایجاد، `1` ویرایش، `2` حذف، `3` ایجاد/ویرایش و `4` بدون تغییر.
