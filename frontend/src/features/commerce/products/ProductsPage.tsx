"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Barcode,
  Check,
  Loader2,
  Plus,
  Search,
  Scale,
  Settings2,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import {
  commerceApi,
  type Product,
  type ProductType,
} from "@/lib/api/commerce";
import { errorMessage, money } from "../constants";
import {
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  inputClass,
  Loading,
  SectionHeader,
} from "../components/CommerceShell";

export default function ProductsPage() {
  const canCreate = usePermission("create", "products");
  const canDelete = usePermission("delete", "products");
  const canManageCodes = usePermission("manage", "product-codes");
  const canReadPricing = usePermission("read", "pricing");
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<Product[]>([]);
  const [types, setTypes] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [typeId, setTypeId] = useState("");
  const [review, setReview] = useState("");
  const [create, setCreate] = useState(false);
  const [codes, setCodes] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, t] = await Promise.all([
        commerceApi.products.list({
          search: q,
          typeId,
          priceReviewNeeded: review,
          limit: 100,
        }),
        commerceApi.products.types(),
      ]);
      setRows(p.data.items);
      setTypes(t.data);
    } catch (e) {
      show("error", errorMessage(e, "دریافت کالاها ناموفق بود"));
    } finally {
      setLoading(false);
    }
  }, [q, typeId, review, show]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);
  const remove = async (p: Product) => {
    if (
      !confirm(
        `کالای «${p.fullName}» حذف شود؟ کالاهای دارای سابقه فقط غیرفعال می‌شوند.`,
      )
    )
      return;
    try {
      const { data } = await commerceApi.products.remove(p.id);
      show(
        "success",
        data.deactivated
          ? "کالا به دلیل داشتن سابقه غیرفعال شد"
          : "کالا حذف شد",
      );
      void load();
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  return (
    <>
      <SectionHeader
        title="کالاها و ساختار کدینگ"
        description="کد ۹ رقمی از نوع ۲ رقمی، دسته ۳ رقمی و کد دستی ۴ رقمی ساخته می‌شود."
        action={
          <div className="flex gap-2">
            {canManageCodes && (
              <button
                className={buttonSecondary}
                onClick={() => setCodes(true)}
              >
                <Settings2 size={17} />
                مدیریت کدها
              </button>
            )}
            {canCreate && (
              <button className={buttonPrimary} onClick={() => setCreate(true)}>
                <Plus size={17} />
                تعریف کالا
              </button>
            )}
          </div>
        }
      />
      <div className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 md:grid-cols-[1fr_220px_220px] dark:border-zinc-800 dark:bg-zinc-900">
        <label className="relative">
          <Search className="absolute right-3 top-3 text-zinc-400" size={18} />
          <input
            className={`${inputClass} pr-10`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="نام، کد، برند یا مدل"
          />
        </label>
        <select
          className={inputClass}
          value={typeId}
          onChange={(e) => setTypeId(e.target.value)}
        >
          <option value="">همه انواع</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.code} — {t.name}
            </option>
          ))}
        </select>
        <select
          className={inputClass}
          value={review}
          onChange={(e) => setReview(e.target.value)}
        >
          <option value="">همه وضعیت‌های قیمت</option>
          <option value="true">نیازمند بازبینی قیمت</option>
          <option value="false">قیمت به‌روز</option>
        </select>
      </div>
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <EmptyState text="کالایی پیدا نشد." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[900px] text-right text-sm">
            <thead className="bg-zinc-50 text-xs text-zinc-500 dark:bg-zinc-800">
              <tr>
                <th className="p-4">کد</th>
                <th>نام کامل</th>
                <th>ساختار</th>
                <th>قیمت خرید آخر</th>
                <th>قیمت فروش</th>
                <th>وضعیت</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/50"
                >
                  <td className="p-4 font-mono font-bold">{p.code}</td>
                  <td>
                    <b>{p.fullName}</b>
                    <div className="text-xs text-zinc-500">
                      {p.trackSerial ? "ردیابی سریال" : "ردیابی تعدادی"}
                    </div>
                  </td>
                  <td>
                    {p.type.name} / {p.category.name}
                  </td>
                  <td>{money(p.lastPurchasePrice)}</td>
                  <td>{money(p.currentPrice)}</td>
                  <td>
                    {!p.isActive ? (
                      <span className="text-zinc-400">غیرفعال</span>
                    ) : p.priceReviewNeeded ? (
                      canReadPricing ? (
                        <Link
                          href="/dashboard/commerce/pricing"
                          className="rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 hover:bg-amber-100"
                        >
                          بازبینی قیمت
                        </Link>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-700">
                          بازبینی قیمت
                        </span>
                      )
                    ) : (
                      <span className="text-emerald-600">فعال</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <a
                        className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                        href={commerceApi.products.labelPrintUrl(p.id)}
                        target="_blank"
                        rel="noreferrer"
                        title="چاپ لیبل"
                      >
                        <Barcode size={17} />
                      </a>
                      {p.priceReviewNeeded && canReadPricing && (
                        <Link
                          className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                          href="/dashboard/commerce/pricing"
                          title="قیمت‌گذاری"
                        >
                          <Scale size={17} />
                        </Link>
                      )}
                      {canDelete && (
                        <button
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                          onClick={() => remove(p)}
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ProductModal
        open={create}
        types={types}
        onClose={() => setCreate(false)}
        onSaved={() => {
          setCreate(false);
          show("success", "کالا تعریف شد");
          void load();
        }}
      />
      <CodeManager
        open={codes}
        types={types}
        onClose={() => setCodes(false)}
        onSaved={load}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}

function ProductModal({
  open,
  types,
  onClose,
  onSaved,
}: {
  open: boolean;
  types: ProductType[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [data, setData] = useState({
    typeId: "",
    categoryId: "",
    itemCode: "",
    definitionSuffix: "",
    brand: "",
    model: "",
    grade: "",
    extraPrefix: "",
    color: "",
    trackSerial: false,
  });
  const [check, setCheck] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const categories = types.find((t) => t.id === data.typeId)?.categories || [];
  useEffect(() => {
    if (
      !open ||
      !data.typeId ||
      !data.categoryId ||
      !/^[0-9]{4}$/.test(data.itemCode)
    ) {
      setCheck(null);
      return;
    }
    const t = setTimeout(
      () =>
        commerceApi.products
          .check(data)
          .then((r) => setCheck(r.data))
          .catch(() => setCheck(null)),
      350,
    );
    return () => clearTimeout(t);
  }, [open, data]);
  const field = (key: keyof typeof data, value: string | boolean) =>
    setData((v) => ({ ...v, [key]: value }));
  const save = async () => {
    setError("");
    if (!data.typeId || !data.categoryId || !/^[0-9]{4}$/.test(data.itemCode))
      return setError("نوع، دسته و کد چهاررقمی کالا الزامی است.");
    if (check?.codeTaken || check?.nameTaken)
      return setError("تعارض کد یا نام را قبل از ثبت برطرف کنید.");
    setBusy(true);
    try {
      await commerceApi.products.create(
        Object.fromEntries(
          Object.entries(data).map(([k, v]) => [
            k,
            typeof v === "string" ? v.trim() || undefined : v,
          ]),
        ),
      );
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
      title="تعریف کالای جدید"
      subtitle="نام کامل و کد نهایی هم‌زمان با ورود اطلاعات کنترل می‌شوند."
      maxWidth="max-w-3xl"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <select
          className={inputClass}
          value={data.typeId}
          onChange={(e) =>
            setData((v) => ({ ...v, typeId: e.target.value, categoryId: "" }))
          }
        >
          <option value="">نوع دو رقمی</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.code} — {t.name}
            </option>
          ))}
        </select>
        <select
          className={inputClass}
          value={data.categoryId}
          onChange={(e) => field("categoryId", e.target.value)}
        >
          <option value="">دسته سه رقمی</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
        <input
          className={inputClass}
          inputMode="numeric"
          maxLength={4}
          value={data.itemCode}
          onChange={(e) => field("itemCode", e.target.value.replace(/\D/g, ""))}
          placeholder="کد دستی چهاررقمی"
        />
        {(
          [
            "definitionSuffix",
            "brand",
            "model",
            "grade",
            "extraPrefix",
            "color",
          ] as const
        ).map((k) => (
          <input
            key={k}
            className={inputClass}
            value={data[k]}
            onChange={(e) => field(k, e.target.value)}
            placeholder={
              (
                {
                  definitionSuffix: "پسوند تعریف",
                  brand: "برند",
                  model: "مدل",
                  grade: "درجه / اکونومی",
                  extraPrefix: "پیش‌کد اضافه",
                  color: "رنگ و کد رنگ",
                } as any
              )[k]
            }
          />
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={data.trackSerial}
          onChange={(e) => field("trackSerial", e.target.checked)}
        />
        هر واحد دارای شماره سریال مستقل است
      </label>
      {check && (
        <div
          className={`mt-4 rounded-xl p-3 text-sm ${check.codeTaken || check.nameTaken ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
        >
          <b>{check.code}</b> — {check.fullName}
          {check.warnings?.map((w: string) => (
            <div key={w}>{w}</div>
          ))}
        </div>
      )}
      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
          {error}
        </p>
      )}
      <button
        className={`${buttonPrimary} mt-4 w-full`}
        disabled={busy}
        onClick={save}
      >
        {busy ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <Check size={17} />
        )}
        ثبت کالا
      </button>
    </Modal>
  );
}

function CodeManager({
  open,
  types,
  onClose,
  onSaved,
}: {
  open: boolean;
  types: ProductType[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [typeId, setTypeId] = useState("");
  const [typeCode, setTypeCode] = useState("");
  const [typeName, setTypeName] = useState("");
  const [catCode, setCatCode] = useState("");
  const [catName, setCatName] = useState("");
  const [error, setError] = useState("");
  const addType = async () => {
    try {
      await commerceApi.products.createType({ code: typeCode, name: typeName });
      setTypeCode("");
      setTypeName("");
      await onSaved();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const addCat = async () => {
    try {
      await commerceApi.products.createCategory(typeId, {
        code: catCode,
        name: catName,
      });
      setCatCode("");
      setCatName("");
      await onSaved();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="مدیریت ساختار کدینگ"
      subtitle="نوع ۲ رقمی + دسته ۳ رقمی + کد کالا ۴ رقمی"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <div>
          <h4 className="mb-2 font-bold">نوع جدید</h4>
          <div className="grid gap-2 grid-cols-[100px_1fr_auto]">
            <input
              className={inputClass}
              maxLength={2}
              value={typeCode}
              onChange={(e) => setTypeCode(e.target.value.replace(/\D/g, ""))}
              placeholder="01"
            />
            <input
              className={inputClass}
              value={typeName}
              onChange={(e) => setTypeName(e.target.value)}
              placeholder="نام نوع"
            />
            <button
              className={buttonPrimary}
              disabled={!/^\d{2}$/.test(typeCode) || !typeName.trim()}
              onClick={addType}
            >
              افزودن
            </button>
          </div>
        </div>
        <div>
          <h4 className="mb-2 font-bold">دسته جدید</h4>
          <div className="grid gap-2 md:grid-cols-[1fr_100px_1fr_auto]">
            <select
              className={inputClass}
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
            >
              <option value="">نوع والد</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} — {t.name}
                </option>
              ))}
            </select>
            <input
              className={inputClass}
              maxLength={3}
              value={catCode}
              onChange={(e) => setCatCode(e.target.value.replace(/\D/g, ""))}
              placeholder="001"
            />
            <input
              className={inputClass}
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="نام دسته"
            />
            <button
              className={buttonPrimary}
              disabled={!typeId || !/^\d{3}$/.test(catCode) || !catName.trim()}
              onClick={addCat}
            >
              افزودن
            </button>
          </div>
        </div>
        {error && (
          <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
            {error}
          </p>
        )}
        <div className="max-h-56 overflow-auto rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
          {types.map((t) => (
            <div key={t.id} className="mb-3">
              <b>
                {t.code} — {t.name}
              </b>
              <div className="mt-1 flex flex-wrap gap-1">
                {t.categories.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-lg bg-zinc-100 px-2 py-1 text-xs dark:bg-zinc-800"
                  >
                    {c.code} {c.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
