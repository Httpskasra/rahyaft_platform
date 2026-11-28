"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ClipboardCheck,
  Eye,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import {
  warehouseApi,
  type Stocktake,
  type StocktakeSheet,
  type StocktakeStatus,
  type Warehouse,
} from "@/lib/api/warehouse";
import {
  errorMessage,
  faDate,
  sheetFa,
  statusClass,
  stocktakeFa,
} from "../constants";
import {
  Empty,
  Header,
  inputClass,
  Loading,
  primary,
  secondary,
} from "../components/WarehouseShell";

export default function StocktakesPage() {
  const canRead = usePermission("read", "stocktakes");
  const canManage = usePermission("manage", "stocktakes");
  const canCount = usePermission("count", "stocktakes");
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<Stocktake[]>([]);
  const [mine, setMine] = useState<Stocktake | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<StocktakeStatus | "">("");
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Stocktake | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (canRead)
        setRows(
          (await warehouseApi.stocktakes.list({ status, limit: 100 })).data
            .items,
        );
      if (canCount) setMine((await warehouseApi.stocktakes.mine()).data);
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [canCount, canRead, show, status]);
  useEffect(() => {
    void load();
  }, [load]);
  const open = async (id: string) => {
    try {
      setSelected(
        canRead
          ? (await warehouseApi.stocktakes.get(id)).data
          : (await warehouseApi.stocktakes.mine()).data,
      );
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  const action = async (type: "finalize" | "cancel") => {
    if (!selected) return;
    if (
      !confirm(
        type === "finalize"
          ? "موجودی سیستم مطابق اختلاف شمارش اصلاح و اسناد تعدیل صادر شود؟"
          : "انبارگردانی لغو و قفل انبارها باز شود؟",
      )
    )
      return;
    try {
      if (type === "finalize")
        await warehouseApi.stocktakes.finalize(selected.id);
      else await warehouseApi.stocktakes.cancel(selected.id);
      show(
        "success",
        type === "finalize" ? "انبارگردانی نهایی شد" : "انبارگردانی لغو شد",
      );
      setSelected(null);
      void load();
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  return (
    <>
      <Header
        title="انبارگردانی"
        description="در زمان شمارش، انبارهای منتخب قفل می‌شوند؛ فقط پس از ارسال همه برگه‌ها امکان ثبت تعدیل نهایی وجود دارد."
        action={
          canManage ? (
            <button className={primary} onClick={() => setCreating(true)}>
              <Plus size={17} />
              شروع انبارگردانی
            </button>
          ) : undefined
        }
      />
      {mine && canCount && (
        <button
          onClick={() => void open(mine.id)}
          className="flex w-full items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-right text-indigo-800"
        >
          <span>
            <b>برگه شمارش فعال من: {mine.number}</b>
            <small className="mt-1 block">
              موجودی این انبار تا پایان عملیات قفل است.
            </small>
          </span>
          <ClipboardCheck />
        </button>
      )}
      {canRead && (
        <div className="flex justify-end">
          <select
            className={`${inputClass} max-w-xs`}
            value={status}
            onChange={(e) => setStatus(e.target.value as StocktakeStatus | "")}
          >
            <option value="">همه وضعیت‌ها</option>
            {Object.entries(stocktakeFa).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      )}
      {loading ? (
        <Loading />
      ) : canRead ? (
        rows.length === 0 ? (
          <Empty text="انبارگردانی‌ای ثبت نشده است." />
        ) : (
          <div className="grid gap-3">
            {rows.map((row) => (
              <button
                key={row.id}
                onClick={() => void open(row.id)}
                className="grid items-center gap-3 rounded-2xl border bg-white p-4 text-right md:grid-cols-[1fr_160px_150px_30px] dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <b>{row.number}</b>
                  <div className="text-xs text-zinc-500">
                    شروع: {faDate(row.startedAt)}
                  </div>
                </div>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass[row.status]}`}
                >
                  {stocktakeFa[row.status]}
                </span>
                <span className="text-sm">
                  {row._count?.warehouses ?? 0} انبار
                </span>
                <Eye size={17} />
              </button>
            ))}
          </div>
        )
      ) : (
        !mine && <Empty text="برگه شمارش فعالی برای شما وجود ندارد." />
      )}
      <CreateStocktake
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={() => {
          setCreating(false);
          show("success", "انبارگردانی شروع و انبارهای منتخب قفل شدند");
          void load();
        }}
      />
      <StocktakeDetail
        value={selected}
        canManage={canManage}
        canCount={canCount}
        onClose={() => setSelected(null)}
        onRefresh={() => selected && void open(selected.id)}
        onAction={action}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}

function CreateStocktake({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open)
      warehouseApi.warehouses
        .list()
        .then((r) =>
          setWarehouses(r.data.filter((w) => w.parentId && w.isActive)),
        )
        .catch((e) => setError(errorMessage(e)));
  }, [open]);
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await warehouseApi.stocktakes.create({
        warehouseIds: selected.length ? selected : undefined,
        notes: notes || undefined,
      });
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
      title="شروع انبارگردانی"
      subtitle="اگر هیچ موردی انتخاب نشود، تمام زیرانبارهای فعال وارد شمارش می‌شوند."
      maxWidth="max-w-2xl"
    >
      <div className="max-h-64 space-y-2 overflow-y-auto">
        {warehouses.map((w) => (
          <label
            key={w.id}
            className="flex items-center gap-3 rounded-xl border p-3 text-sm dark:border-zinc-700"
          >
            <input
              type="checkbox"
              checked={selected.includes(w.id)}
              onChange={(e) =>
                setSelected((v) =>
                  e.target.checked
                    ? [...v, w.id]
                    : v.filter((id) => id !== w.id),
                )
              }
            />
            <span>
              <b>
                {w.number} — {w.name}
              </b>
              <small className="block text-zinc-500">
                انباردار: {w.keeper?.name ?? "تعیین نشده"}
              </small>
            </span>
          </label>
        ))}
      </div>
      <textarea
        className={`${inputClass} mt-3 h-20 py-3`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="یادداشت شروع"
      />
      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        className={`${primary} mt-4 w-full`}
        disabled={busy}
        onClick={() => void save()}
      >
        {busy && <Loader2 className="animate-spin" size={17} />}شروع و قفل
        انبارها
      </button>
    </Modal>
  );
}

function StocktakeDetail({
  value,
  canManage,
  canCount,
  onClose,
  onRefresh,
  onAction,
}: {
  value: Stocktake | null;
  canManage: boolean;
  canCount: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onAction: (type: "finalize" | "cancel") => void;
}) {
  const [sheet, setSheet] = useState<StocktakeSheet | null>(null);
  const allSubmitted =
    !!value?.sheets?.length &&
    value.sheets.every((s) => s.status === "SUBMITTED");
  return (
    <>
      <Modal
        open={!!value}
        onClose={onClose}
        title={`انبارگردانی ${value?.number ?? ""}`}
        subtitle={value ? stocktakeFa[value.status] : undefined}
        maxWidth="max-w-5xl"
      >
        {value && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {value.sheets?.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSheet(s)}
                  className="rounded-xl border p-4 text-right dark:border-zinc-700"
                >
                  <b>
                    {s.warehouse.number} — {s.warehouse.name}
                  </b>
                  <span
                    className={`mt-2 block w-fit rounded-full px-2 py-1 text-xs ${statusClass[s.status]}`}
                  >
                    {sheetFa[s.status]}
                  </span>
                  <small className="mt-2 block text-zinc-500">
                    {s.lines.length} کالا •{" "}
                    {
                      s.lines.filter(
                        (l) => l.state !== "MATCH" && l.state !== "UNCOUNTED",
                      ).length
                    }{" "}
                    مغایرت
                  </small>
                </button>
              ))}
            </div>
            {value.status === "COUNTING" && canManage && (
              <div className="flex flex-wrap gap-2">
                <button
                  className={primary}
                  disabled={!allSubmitted}
                  onClick={() => onAction("finalize")}
                >
                  <Check size={16} />
                  نهایی‌سازی و ثبت تعدیل
                </button>
                <button
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white"
                  onClick={() => onAction("cancel")}
                >
                  <X size={16} className="inline" /> لغو انبارگردانی
                </button>
                {!allSubmitted && (
                  <span className="self-center text-xs text-amber-700">
                    تمام برگه‌ها باید ارسال شده باشند.
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
      <CountSheet
        value={value}
        sheet={sheet}
        canManage={canManage}
        canCount={canCount}
        onClose={() => setSheet(null)}
        onSaved={() => {
          setSheet(null);
          onRefresh();
        }}
      />
    </>
  );
}

function CountSheet({
  value,
  sheet,
  canManage,
  canCount,
  onClose,
  onSaved,
}: {
  value: Stocktake | null;
  sheet: StocktakeSheet | null;
  canManage: boolean;
  canCount: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setCounts(
      Object.fromEntries(
        (sheet?.lines ?? []).map((l) => [
          l.productId,
          l.countedQuantity === null ? "" : String(l.countedQuantity),
        ]),
      ),
    );
    setError("");
  }, [sheet]);
  const visible = useMemo(
    () =>
      sheet?.lines.filter((l) =>
        `${l.product.code} ${l.product.fullName}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ) ?? [],
    [search, sheet],
  );
  const save = async (submit = false) => {
    if (!value || !sheet) return;
    setBusy(true);
    setError("");
    try {
      await warehouseApi.stocktakes.save(
        value.id,
        sheet.warehouse.id,
        Object.entries(counts).map(([productId, v]) => ({
          productId,
          countedQuantity: v === "" ? null : Number(v),
        })),
      );
      if (submit)
        await warehouseApi.stocktakes.submit(value.id, sheet.warehouse.id);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const returnSheet = async () => {
    if (!value || !sheet) return;
    setBusy(true);
    try {
      await warehouseApi.stocktakes.returnSheet(
        value.id,
        sheet.warehouse.id,
        note || undefined,
      );
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const editable =
    canCount &&
    value?.status === "COUNTING" &&
    (sheet?.status === "COUNTING" || sheet?.status === "RETURNED");
  return (
    <Modal
      open={!!sheet}
      onClose={onClose}
      title={`برگه شمارش ${sheet?.warehouse.name ?? ""}`}
      subtitle={sheet ? sheetFa[sheet.status] : undefined}
      maxWidth="max-w-5xl"
    >
      {sheet && (
        <div className="space-y-3">
          <label className="relative block">
            <Search
              className="absolute right-3 top-3 text-zinc-400"
              size={17}
            />
            <input
              className={`${inputClass} pr-10`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی کالا"
            />
          </label>
          {sheet.returnNote && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              توضیح بازگشت: {sheet.returnNote}
            </p>
          )}
          <div className="max-h-[55vh] overflow-auto rounded-xl border dark:border-zinc-700">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-800">
                <tr>
                  <th className="p-3 text-right">کالا</th>
                  <th>موجودی سیستم</th>
                  <th className="w-40">شمارش واقعی</th>
                  <th>اختلاف</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((l) => {
                  const entered = counts[l.productId];
                  const diff =
                    entered === "" ? null : Number(entered) - l.systemQuantity;
                  return (
                    <tr
                      key={l.productId}
                      className="border-t dark:border-zinc-700"
                    >
                      <td className="p-3">
                        {l.product.code} — {l.product.fullName}
                      </td>
                      <td>{l.systemQuantity.toLocaleString("fa-IR")}</td>
                      <td className="p-2">
                        <input
                          className={inputClass}
                          disabled={!editable}
                          type="number"
                          min={0}
                          value={entered ?? ""}
                          onChange={(e) =>
                            setCounts((v) => ({
                              ...v,
                              [l.productId]: e.target.value,
                            }))
                          }
                        />
                      </td>
                      <td
                        className={
                          diff === 0
                            ? "text-emerald-600"
                            : diff === null
                              ? "text-zinc-400"
                              : "font-bold text-rose-600"
                        }
                      >
                        {diff === null
                          ? "ثبت نشده"
                          : diff.toLocaleString("fa-IR")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {error && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          {editable && (
            <div className="flex gap-2">
              <button
                className={secondary}
                disabled={busy}
                onClick={() => void save(false)}
              >
                {busy && <Loader2 className="animate-spin" size={16} />}ذخیره
                موقت
              </button>
              <button
                className={primary}
                disabled={busy || Object.values(counts).some((v) => v === "")}
                onClick={() => void save(true)}
              >
                <Check size={16} />
                ارسال نهایی برگه
              </button>
            </div>
          )}
          {canManage && sheet.status === "SUBMITTED" && (
            <div className="flex gap-2">
              <input
                className={inputClass}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="دلیل بازگشت برای اصلاح"
              />
              <button
                className={secondary}
                disabled={busy}
                onClick={() => void returnSheet()}
              >
                <RotateCcw size={16} />
                بازگرداندن
              </button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
