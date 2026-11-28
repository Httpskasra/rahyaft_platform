"use client";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Eye,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import { commerceApi, type Product } from "@/lib/api/commerce";
import {
  warehouseApi,
  type StockTransfer,
  type TransferStatus,
  type Warehouse,
} from "@/lib/api/warehouse";
import { errorMessage, faDate, statusClass, transferFa } from "../constants";
import {
  Empty,
  Header,
  inputClass,
  Loading,
  primary,
  secondary,
} from "../components/WarehouseShell";
type Line = { key: string; productId: string; quantity: number };
const blank = (): Line => ({
  key: crypto.randomUUID(),
  productId: "",
  quantity: 1,
});
export default function TransfersPage() {
  const canCreate = usePermission("create", "warehouse-transfers");
  const canApprove = usePermission("approve", "warehouse-transfers");
  const canReceive = usePermission("receive", "warehouse-transfers");
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<StockTransfer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TransferStatus | "">("");
  const [create, setCreate] = useState(false);
  const [selected, setSelected] = useState<StockTransfer | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(
        (await warehouseApi.transfers.list({ search, status, limit: 100 })).data
          .items,
      );
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [search, status, show]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);
  useEffect(() => {
    Promise.all([warehouseApi.warehouses.list(), commerceApi.products.all()])
      .then(([w, p]) => {
        setWarehouses(w.data.filter((x) => x.parentId && x.isActive));
        setProducts(p);
      })
      .catch(() => {});
  }, []);
  const detail = async (id: string) => {
    try {
      setSelected((await warehouseApi.transfers.get(id)).data);
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  const act = async (type: "approve" | "reject" | "receive", reason = "") => {
    if (!selected) return;
    try {
      if (type === "approve") await warehouseApi.transfers.approve(selected.id);
      if (type === "reject")
        await warehouseApi.transfers.reject(selected.id, reason);
      if (type === "receive") await warehouseApi.transfers.receive(selected.id);
      show(
        "success",
        type === "approve"
          ? "موجودی از مبدأ کسر و انتقال ارسال شد"
          : type === "receive"
            ? "ورود کالا به مقصد ثبت شد"
            : "درخواست انتقال رد شد",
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
        title="انتقال بین انبارها"
        description="انبار مقصد درخواست می‌کند؛ انبار مبدأ با برداشت FEFO تأیید و مقصد پس از رسیدن، دریافت را ثبت می‌کند."
        action={
          canCreate ? (
            <button className={primary} onClick={() => setCreate(true)}>
              <Plus size={16} />
              درخواست انتقال
            </button>
          ) : undefined
        }
      />
      <div className="grid gap-3 rounded-2xl border bg-white p-4 md:grid-cols-[1fr_220px] dark:border-zinc-800 dark:bg-zinc-900">
        <label className="relative">
          <Search size={17} className="absolute right-3 top-3 text-zinc-400" />
          <input
            className={`${inputClass} pr-10`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="شماره، انبار یا کالا"
          />
        </label>
        <select
          className={inputClass}
          value={status}
          onChange={(e) => setStatus(e.target.value as TransferStatus | "")}
        >
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(transferFa).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty text="انتقالی پیدا نشد." />
      ) : (
        <div className="grid gap-3">
          {rows.map((t) => (
            <button
              key={t.id}
              onClick={() => detail(t.id)}
              className="grid items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-right md:grid-cols-[1fr_1fr_160px_120px_25px] dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div>
                <b>{t.number}</b>
                <div className="text-xs text-zinc-500">
                  {t.requestedBy.name} · {faDate(t.createdAt)}
                </div>
              </div>
              <div className="text-sm">
                {t.fromWarehouse.name} ← {t.toWarehouse.name}
              </div>
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass[t.status]}`}
              >
                {transferFa[t.status]}
              </span>
              <span className="text-xs">{t.lines.length} قلم</span>
              <Eye size={16} />
            </button>
          ))}
        </div>
      )}
      <CreateTransfer
        open={create}
        warehouses={warehouses}
        products={products}
        onClose={() => setCreate(false)}
        onSaved={() => {
          setCreate(false);
          show("success", "درخواست انتقال ثبت شد");
          void load();
        }}
      />
      <TransferDetail
        transfer={selected}
        canApprove={canApprove}
        canReceive={canReceive}
        onClose={() => setSelected(null)}
        onAct={act}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}
function CreateTransfer({
  open,
  warehouses,
  products,
  onClose,
  onSaved,
}: {
  open: boolean;
  warehouses: Warehouse[];
  products: Product[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    if (
      !from ||
      !to ||
      from === to ||
      lines.some((x) => !x.productId || x.quantity < 1)
    )
      return setError("مبدأ، مقصد متفاوت و اقلام معتبر الزامی است.");
    if (new Set(lines.map((x) => x.productId)).size !== lines.length)
      return setError("کالای تکراری مجاز نیست.");
    setBusy(true);
    try {
      await warehouseApi.transfers.create({
        fromWarehouseId: from,
        toWarehouseId: to,
        notes: notes || undefined,
        lines: lines.map((x) => ({
          productId: x.productId,
          quantity: x.quantity,
        })),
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
      title="درخواست انتقال کالا"
      subtitle="شما باید انباردار مقصد باشید؛ انباردار مبدأ درخواست را تصمیم‌گیری می‌کند."
      maxWidth="max-w-3xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          className={inputClass}
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        >
          <option value="">انبار مبدأ</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.number} — {w.name}
            </option>
          ))}
        </select>
        <select
          className={inputClass}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        >
          <option value="">انبار مقصد تحت مسئولیت من</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.number} — {w.name}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 space-y-2">
        {lines.map((x) => (
          <div key={x.key} className="grid gap-2 grid-cols-[1fr_120px_36px]">
            <select
              className={inputClass}
              value={x.productId}
              onChange={(e) =>
                setLines((v) =>
                  v.map((y) =>
                    y.key === x.key ? { ...y, productId: e.target.value } : y,
                  ),
                )
              }
            >
              <option value="">کالا</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.fullName}
                </option>
              ))}
            </select>
            <input
              className={inputClass}
              type="number"
              min={1}
              value={x.quantity}
              onChange={(e) =>
                setLines((v) =>
                  v.map((y) =>
                    y.key === x.key
                      ? { ...y, quantity: Number(e.target.value) }
                      : y,
                  ),
                )
              }
            />
            <button
              disabled={lines.length === 1}
              onClick={() => setLines((v) => v.filter((y) => y.key !== x.key))}
              className="text-rose-500 disabled:opacity-30"
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      <button
        className={`${secondary} mt-2`}
        onClick={() => setLines((v) => [...v, blank()])}
      >
        <Plus size={16} />
        قلم جدید
      </button>
      <textarea
        className={`${inputClass} mt-3 h-20 py-3`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="توضیحات"
      />
      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
          {error}
        </p>
      )}
      <button
        className={`${primary} mt-4 w-full`}
        disabled={busy}
        onClick={save}
      >
        {busy ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <ArrowLeftRight size={17} />
        )}
        ثبت درخواست
      </button>
    </Modal>
  );
}
function TransferDetail({
  transfer,
  canApprove,
  canReceive,
  onClose,
  onAct,
}: {
  transfer: StockTransfer | null;
  canApprove: boolean;
  canReceive: boolean;
  onClose: () => void;
  onAct: (a: "approve" | "reject" | "receive", r?: string) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Modal
      open={!!transfer}
      onClose={onClose}
      title={`انتقال ${transfer?.number || ""}`}
      maxWidth="max-w-3xl"
    >
      {transfer && (
        <div className="space-y-4">
          <div className="flex justify-between">
            <span>
              {transfer.fromWarehouse.name} ← {transfer.toWarehouse.name}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass[transfer.status]}`}
            >
              {transferFa[transfer.status]}
            </span>
          </div>
          <div className="divide-y rounded-xl border dark:divide-zinc-800 dark:border-zinc-700">
            {transfer.lines.map((l) => (
              <div key={l.id} className="flex justify-between p-3 text-sm">
                <span>
                  {l.product.code} — {l.product.fullName}
                </span>
                <b>{l.requestedQuantity.toLocaleString("fa-IR")}</b>
              </div>
            ))}
          </div>
          {transfer.rejectReason && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              علت رد: {transfer.rejectReason}
            </p>
          )}
          {transfer.status === "REQUESTED" && canApprove && (
            <>
              <input
                className={inputClass}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="علت رد (در صورت رد)"
              />
              <div className="flex gap-2">
                <button className={primary} onClick={() => onAct("approve")}>
                  <Check size={16} />
                  تأیید و ارسال با FEFO
                </button>
                <button
                  disabled={reason.trim().length < 2}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
                  onClick={() => onAct("reject", reason)}
                >
                  رد درخواست
                </button>
              </div>
            </>
          )}
          {transfer.status === "IN_TRANSIT" && canReceive && (
            <button
              className={`${primary} w-full`}
              onClick={() => onAct("receive")}
            >
              <Check size={16} />
              تأیید دریافت در مقصد
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
