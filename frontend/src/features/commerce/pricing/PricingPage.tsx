"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  History,
  Loader2,
  RefreshCw,
  Settings2,
  Sparkles,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import {
  commerceApi,
  type PricingCalculation,
  type PricingSettings,
  type Product,
  type ProductPriceHistory,
} from "@/lib/api/commerce";
import { errorMessage, faDate, money } from "../constants";
import {
  AccessDenied,
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  inputClass,
  Loading,
  SectionHeader,
} from "../components/CommerceShell";

type ReviewProduct = Pick<
  Product,
  | "id"
  | "code"
  | "fullName"
  | "lastPurchasePrice"
  | "lastPurchaseAt"
  | "currentPrice"
>;
type TypeProfit = {
  typeId: string;
  code: string;
  name: string;
  profitPercent: number;
};

export default function PricingPage() {
  const canRead = usePermission("read", "pricing");
  const canApprove = usePermission("approve", "pricing");
  const canSettings = usePermission("manage-settings", "pricing");
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<ReviewProduct[]>([]);
  const [settings, setSettings] = useState<PricingSettings | null>(null);
  const [profits, setProfits] = useState<TypeProfit[]>([]);
  const [loading, setLoading] = useState(canRead);
  const [selected, setSelected] = useState<ReviewProduct | null>(null);
  const [config, setConfig] = useState(false);

  const load = useCallback(async () => {
    if (!canRead) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [review, settingsResult, profitsResult] = await Promise.all([
        commerceApi.pricing.reviewNeeded(),
        commerceApi.pricing.settings(),
        commerceApi.pricing.typeProfits(),
      ]);
      setRows(review.data);
      setSettings(settingsResult.data);
      setProfits(profitsResult.data);
    } catch (e) {
      show("error", errorMessage(e, "دریافت اطلاعات قیمت‌گذاری ناموفق بود"));
    } finally {
      setLoading(false);
    }
  }, [canRead, show]);
  useEffect(() => {
    void load();
  }, [load]);

  if (!canRead)
    return (
      <>
        <SectionHeader title="قیمت‌گذاری" />
        <AccessDenied />
        <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          برای مشاهده صف، محاسبه قیمت و تاریخچه، مجوز <b>pricing:read</b> لازم
          است. مجوز تصویب یا تنظیم به‌تنهایی جایگزین دسترسی خواندن نیست.
        </div>
      </>
    );
  return (
    <>
      <SectionHeader
        title="قیمت‌گذاری و بازبینی"
        description="با ثبت خرید و تغییر قیمت خرید، کالا وارد صف بازبینی می‌شود. تصویب، یک snapshot کامل از خرید، هزینه‌ها، سود نوع کالا و قیمت فروش در تاریخچه نگه می‌دارد."
        action={
          canSettings ? (
            <button className={buttonSecondary} onClick={() => setConfig(true)}>
              <Settings2 size={17} />
              پارامترهای قیمت
            </button>
          ) : undefined
        }
      />
      {settings && <PricingSummary settings={settings} pending={rows.length} />}
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <EmptyState text="قیمت همه کالاها به‌روز است." />
      ) : (
        <div className="grid gap-3">
          {rows.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              className="grid items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-right transition hover:border-amber-400 md:grid-cols-[1fr_190px_190px_150px] dark:border-amber-900 dark:bg-amber-950/20"
            >
              <div>
                <b>{p.fullName}</b>
                <div className="text-xs text-zinc-500">{p.code}</div>
              </div>
              <div className="text-sm">
                آخرین خرید: <b>{money(p.lastPurchasePrice)}</b>
              </div>
              <div className="text-sm">
                فروش فعلی: <b>{money(p.currentPrice)}</b>
              </div>
              <span className="text-xs text-zinc-500">
                {faDate(p.lastPurchaseAt)}
              </span>
            </button>
          ))}
        </div>
      )}
      <PriceModal
        product={selected}
        canApprove={canApprove}
        onClose={() => setSelected(null)}
        onSaved={() => {
          setSelected(null);
          show("success", "قیمت فروش تصویب و در تاریخچه ثبت شد");
          void load();
        }}
      />
      <SettingsModal
        open={config}
        settings={settings}
        profits={profits}
        onClose={() => setConfig(false)}
        onSaved={() => {
          setConfig(false);
          show("success", "پارامترهای قیمت‌گذاری ذخیره شد");
          void load();
        }}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}

function PricingSummary({
  settings,
  pending,
}: {
  settings: PricingSettings;
  pending: number;
}) {
  const values = [
    { label: "سربار", value: settings.overheadPercent },
    { label: "مالیات سود", value: settings.profitTaxPercent },
    { label: "ارزش افزوده", value: settings.vatPercent },
    { label: "حمل", value: settings.shippingPercent },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {values.map((x) => (
        <div
          key={x.label}
          className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <span className="text-xs text-zinc-500">{x.label}</span>
          <div className="mt-1 text-xl font-black">
            {x.value.toLocaleString("fa-IR")}٪
          </div>
        </div>
      ))}
      <div className="rounded-2xl bg-indigo-600 p-4 text-white">
        <span className="text-xs text-indigo-200">در انتظار بازبینی</span>
        <div className="mt-1 text-xl font-black">
          {pending.toLocaleString("fa-IR")} کالا
        </div>
      </div>
    </div>
  );
}

function PriceModal({
  product,
  canApprove,
  onClose,
  onSaved,
}: {
  product: ReviewProduct | null;
  canApprove: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [selling, setSelling] = useState("");
  const [calc, setCalc] = useState<PricingCalculation | null>(null);
  const [history, setHistory] = useState<ProductPriceHistory[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!product) {
      setCalc(null);
      setHistory([]);
      return;
    }
    setLoading(true);
    setError("");
    setSelling(product.currentPrice?.toString() ?? "");
    Promise.all([
      commerceApi.pricing.calculate(product.id),
      commerceApi.pricing.history(product.id),
    ])
      .then(([calculation, historyResult]) => {
        setCalc(calculation.data);
        setHistory(historyResult.data);
        if (product.currentPrice == null)
          setSelling(String(calculation.data.costPrice));
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [product]);
  useEffect(() => {
    if (
      !product ||
      selling === "" ||
      !Number.isFinite(Number(selling)) ||
      Number(selling) < 0
    )
      return;
    const timer = setTimeout(
      () =>
        commerceApi.pricing
          .calculate(product.id, Number(selling))
          .then((r) => setCalc(r.data))
          .catch((e) => setError(errorMessage(e))),
      300,
    );
    return () => clearTimeout(timer);
  }, [selling, product]);
  const belowCost = (calc?.differenceAmount ?? 0) < 0;
  const valid =
    selling !== "" && Number.isFinite(Number(selling)) && Number(selling) >= 0;
  const approve = async () => {
    if (!product || !valid) return;
    if (
      belowCost &&
      !confirm(
        "قیمت فروش از قیمت تمام‌شده کمتر است و زیان خالص ایجاد می‌کند. با این حال تصویب شود؟",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await commerceApi.pricing.approve(product.id, Number(selling));
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={!!product}
      onClose={onClose}
      title={product?.fullName ?? ""}
      subtitle={product?.code}
      maxWidth="max-w-4xl"
      bodyClassName="max-h-[80vh] overflow-y-auto"
    >
      {loading ? (
        <Loading />
      ) : (
        calc && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="آخرین خرید" value={money(calc.purchasePrice)} />
              <Metric
                label="جمع درصدها"
                value={`${calc.totalPercent.toLocaleString("fa-IR")}٪`}
              />
              <Metric label="قیمت تمام‌شده" value={money(calc.costPrice)} />
            </div>
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
              <h4 className="mb-3 font-bold">اجزای محاسبه</h4>
              <div className="grid gap-2 text-sm sm:grid-cols-5">
                {[
                  { l: "سربار", v: calc.percents.overhead },
                  { l: "مالیات سود", v: calc.percents.profitTax },
                  { l: "ارزش افزوده", v: calc.percents.vat },
                  { l: "حمل", v: calc.percents.shipping },
                  { l: "سود نوع کالا", v: calc.percents.typeProfit },
                ].map((x) => (
                  <div
                    key={x.l}
                    className="rounded-lg bg-zinc-50 p-2 text-center dark:bg-zinc-800"
                  >
                    <span className="block text-xs text-zinc-500">{x.l}</span>
                    <b>{x.v.toLocaleString("fa-IR")}٪</b>
                  </div>
                ))}
              </div>
            </div>
            <label className="block text-sm font-bold">
              قیمت فروش پیشنهادی
              <div className="mt-2 flex gap-2">
                <input
                  className={inputClass}
                  type="number"
                  min={0}
                  value={selling}
                  onChange={(e) => setSelling(e.target.value)}
                  inputMode="decimal"
                />
                <button
                  className={buttonSecondary}
                  onClick={() => setSelling(String(calc.costPrice))}
                >
                  <Sparkles size={16} />
                  قیمت تمام‌شده
                </button>
              </div>
            </label>
            {calc.sellingPrice !== undefined && (
              <div
                className={`rounded-xl p-4 text-center ${belowCost ? "bg-rose-50 text-rose-700 dark:bg-rose-950/30" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30"}`}
              >
                {belowCost && (
                  <AlertTriangle className="ml-1 inline" size={18} />
                )}
                <b>
                  {belowCost
                    ? "زیان نسبت به قیمت تمام‌شده"
                    : "مازاد نسبت به قیمت تمام‌شده"}
                  : {money(Math.abs(calc.differenceAmount ?? 0))}
                </b>
                <div className="mt-1 text-sm">
                  تغییر قیمت فروش نسبت به خرید:{" "}
                  {calc.profitLossPercent?.toLocaleString("fa-IR")}٪
                </div>
              </div>
            )}
            {error && (
              <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            {canApprove ? (
              <button
                className={`${buttonPrimary} w-full`}
                disabled={busy || !valid}
                onClick={() => void approve()}
              >
                {busy ? (
                  <Loader2 className="animate-spin" size={17} />
                ) : (
                  <Check size={17} />
                )}
                تصویب قیمت و خروج از صف بازبینی
              </button>
            ) : (
              <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800">
                برای ثبت قیمت نهایی، مجوز <b>pricing:approve</b> لازم است.
              </p>
            )}
            <PriceHistory rows={history} />
          </div>
        )
      )}
    </Modal>
  );
}

function PriceHistory({ rows }: { rows: ProductPriceHistory[] }) {
  return (
    <div className="border-t pt-5 dark:border-zinc-800">
      <h4 className="mb-3 flex items-center gap-2 font-bold">
        <History size={17} />
        تاریخچه قیمت‌های مصوب
      </h4>
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">
          هنوز قیمت مصوبی برای این کالا ثبت نشده است.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border dark:border-zinc-700">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-zinc-50 text-zinc-500 dark:bg-zinc-800">
              <tr>
                <th className="p-3 text-right">تاریخ</th>
                <th>خرید</th>
                <th>جمع درصد</th>
                <th>تمام‌شده</th>
                <th>فروش</th>
                <th>فاصله خالص</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t dark:border-zinc-700">
                  <td className="p-3">
                    {faDate(row.approvedAt)}
                    {row.isCurrent && (
                      <span className="mr-2 rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-700">
                        فعلی
                      </span>
                    )}
                  </td>
                  <td>{money(row.purchasePrice)}</td>
                  <td>{Number(row.totalPercent).toLocaleString("fa-IR")}٪</td>
                  <td>{money(row.costPrice)}</td>
                  <td className="font-bold">{money(row.sellingPrice)}</td>
                  <td
                    className={
                      Number(row.differenceAmount) < 0
                        ? "text-rose-600"
                        : "text-emerald-600"
                    }
                  >
                    {money(row.differenceAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
      <span className="text-xs text-zinc-500">{label}</span>
      <div className="mt-1 font-black">{value}</div>
    </div>
  );
}

function SettingsModal({
  open,
  settings,
  profits,
  onClose,
  onSaved,
}: {
  open: boolean;
  settings: PricingSettings | null;
  profits: TypeProfit[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    overheadPercent: 0,
    profitTaxPercent: 0,
    vatPercent: 0,
    shippingPercent: 0,
  });
  const [typeValues, setTypeValues] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (settings)
      setForm({
        overheadPercent: settings.overheadPercent,
        profitTaxPercent: settings.profitTaxPercent,
        vatPercent: settings.vatPercent,
        shippingPercent: settings.shippingPercent,
      });
    setTypeValues(
      Object.fromEntries(profits.map((p) => [p.typeId, p.profitPercent])),
    );
    setError("");
  }, [settings, profits, open]);
  const values = useMemo(
    () => [...Object.values(form), ...Object.values(typeValues)],
    [form, typeValues],
  );
  const valid = values.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000);
  const save = async () => {
    if (!valid) return setError("همه درصدها باید عددی بین صفر تا ۱۰۰۰ باشند.");
    setBusy(true);
    setError("");
    try {
      await commerceApi.pricing.saveSettings(form);
      const changed = profits.filter(
        (p) => typeValues[p.typeId] !== p.profitPercent,
      );
      for (const p of changed)
        await commerceApi.pricing.setTypeProfit(p.typeId, typeValues[p.typeId]);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="تنظیم پارامترهای قیمت‌گذاری"
      subtitle="درصدها هنگام تصویب قیمت snapshot می‌شوند؛ تغییر امروز، تاریخچه قیمت‌های قبلی را تغییر نمی‌دهد."
      maxWidth="max-w-3xl"
      bodyClassName="max-h-[75vh] overflow-y-auto"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries({
          overheadPercent: "سربار",
          profitTaxPercent: "مالیات سود",
          vatPercent: "ارزش افزوده",
          shippingPercent: "هزینه حمل",
        }).map(([key, label]) => (
          <label key={key} className="text-sm">
            {label} (درصد)
            <input
              className={`${inputClass} mt-1`}
              type="number"
              min={0}
              max={1000}
              step="0.01"
              value={form[key as keyof typeof form]}
              onChange={(e) =>
                setForm((v) => ({ ...v, [key]: Number(e.target.value) }))
              }
            />
          </label>
        ))}
      </div>
      <h4 className="mb-2 mt-5 font-bold">درصد سود هر نوع کالا</h4>
      <div className="space-y-2">
        {profits.map((p) => (
          <label
            key={p.typeId}
            className="grid items-center gap-2 rounded-xl bg-zinc-50 p-3 sm:grid-cols-[1fr_160px] dark:bg-zinc-800"
          >
            <span>
              {p.code} — {p.name}
            </span>
            <input
              className={inputClass}
              type="number"
              min={0}
              max={1000}
              step="0.01"
              value={typeValues[p.typeId] ?? 0}
              onChange={(e) =>
                setTypeValues((v) => ({
                  ...v,
                  [p.typeId]: Number(e.target.value),
                }))
              }
            />
          </label>
        ))}
      </div>
      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        className={`${buttonPrimary} mt-4 w-full`}
        disabled={busy || !valid}
        onClick={() => void save()}
      >
        {busy ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <RefreshCw size={17} />
        )}
        ذخیره همه پارامترها
      </button>
    </Modal>
  );
}
