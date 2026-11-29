"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Eye, Loader2, Plus, Search, Truck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import {
  commerceApi,
  type DeliveryMode,
  type OrderableRequest,
  type PurchaseOrder,
  type PurchaseOrderStatus,
  type Supplier,
  type Warehouse,
} from "@/lib/api/commerce";
import {
  errorMessage,
  faDate,
  labelClass,
  labelFa,
  money,
  orderStatusFa,
  statusClass,
} from "../constants";
import {
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  inputClass,
  Loading,
  SectionHeader,
} from "../components/CommerceShell";

export default function PurchaseOrdersPage() {
  const canCreate = usePermission("create", "purchase-orders");
  const canUpdate = usePermission("update", "purchase-orders");
  const canWarehouses = usePermission("read", "warehouses");
  const canSuppliers = usePermission("read", "suppliers");
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<PurchaseOrderStatus | "">("");
  const [selected, setSelected] = useState<PurchaseOrder | null>(null);
  const [create, setCreate] = useState(false);
  const [orderable, setOrderable] = useState<OrderableRequest[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [transporters, setTransporters] = useState<Supplier[]>([]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(
        (await commerceApi.orders.list({ search: q, status, limit: 100 })).data
          .items,
      );
    } catch (e) {
      show("error", errorMessage(e, "دریافت سفارش‌ها ناموفق بود"));
    } finally {
      setLoading(false);
    }
  }, [q, status, show]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);
  const prepare = async () => {
    try {
      const [orderableResult, warehouseResult, suppliers] = await Promise.all([
        commerceApi.orders.orderable(),
        canWarehouses ? commerceApi.warehouses() : Promise.resolve(null),
        canSuppliers
          ? commerceApi.suppliers.all({ kind: "TRANSPORT" })
          : Promise.resolve([]),
      ]);
      setOrderable(orderableResult.data);
      setWarehouses(
        (warehouseResult?.data ?? []).filter((w) => w.isActive && w.parentId),
      );
      setTransporters(suppliers);
      setCreate(true);
    } catch (e) {
      show("error", errorMessage(e, "داده‌های لازم برای ثبت سفارش دریافت نشد"));
    }
  };
  const detail = async (id: string) => {
    try {
      setSelected((await commerceApi.orders.get(id)).data);
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  const changed = () => {
    setSelected(null);
    show("success", "سفارش به‌روزرسانی شد");
    void load();
  };
  return (
    <>
      <SectionHeader
        title="سفارش‌های خرید"
        description="سفارش از اقلام باقیمانده درخواست‌های تأییدشده ساخته و تا ورود کامل به انبار پیگیری می‌شود."
        action={
          canCreate ? (
            <button className={buttonPrimary} onClick={prepare}>
              <Plus size={17} />
              ثبت سفارش از درخواست
            </button>
          ) : undefined
        }
      />
      {canCreate && (!canWarehouses || !canSuppliers) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30">
          برای تکمیل سفارش، نقش مسئول خرید باید دسترسی مشاهده‌ی{" "}
          <b>warehouses</b> و <b>suppliers</b> را نیز داشته باشد.
        </div>
      )}
      <div className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 md:grid-cols-[1fr_240px] dark:border-zinc-800 dark:bg-zinc-900">
        <label className="relative">
          <Search className="absolute right-3 top-3 text-zinc-400" size={18} />
          <input
            className={`${inputClass} pr-10`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="شماره سفارش، تأمین‌کننده، کالا یا انبار"
          />
        </label>
        <select
          className={inputClass}
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as PurchaseOrderStatus | "")
          }
        >
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(orderStatusFa).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <EmptyState text="سفارشی مطابق فیلترها پیدا نشد." />
      ) : (
        <div className="grid gap-3">
          {rows.map((o) => (
            <button
              key={o.id}
              onClick={() => detail(o.id)}
              className="grid items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-right transition hover:border-indigo-300 md:grid-cols-[1fr_1fr_170px_140px_30px] dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div>
                <b>{o.number}</b>
                <div className="mt-1 text-xs text-zinc-500">
                  {o._count?.items ?? 0} قلم · {faDate(o.orderedAt)}
                </div>
              </div>
              <div className="text-sm">
                <b>{o.supplierName}</b>
                <div className="text-xs text-zinc-500">
                  {o.warehouse?.number} — {o.warehouse?.name}
                </div>
              </div>
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass[o.status]}`}
              >
                {orderStatusFa[o.status]}
              </span>
              <span className="text-sm">
                تحویل: {faDate(o.expectedDeliveryAt)}
              </span>
              <Eye size={17} className="text-zinc-400" />
            </button>
          ))}
        </div>
      )}
      <CreateOrderModal
        open={create}
        onClose={() => setCreate(false)}
        requests={orderable}
        warehouses={warehouses}
        transporters={transporters}
        onSaved={() => {
          setCreate(false);
          show("success", "سفارش خرید ثبت شد");
          void load();
        }}
      />
      <OrderDetail
        order={selected}
        canUpdate={canUpdate}
        onClose={() => setSelected(null)}
        onChanged={changed}
        showError={(m) => show("error", m)}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}

function CreateOrderModal({
  open,
  onClose,
  requests,
  warehouses,
  transporters,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  requests: OrderableRequest[];
  warehouses: Warehouse[];
  transporters: Supplier[];
  onSaved: () => void;
}) {
  const [requestId, setRequestId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [paymentMethod, setPayment] = useState("CASH");
  const [deliveryMode, setDelivery] =
    useState<DeliveryMode>("SUPPLIER_DELIVERY");
  const [transportSupplierId, setTransporter] = useState("");
  const [transportCost, setTransportCost] = useState("");
  const [expected, setExpected] = useState("");
  const [notes, setNotes] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = requests.find((r) => r.id === requestId);
  const supplierOptions = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        label?: import("@/lib/api/commerce").SupplierLabel | null;
        score?: number | null;
      }
    >();
    request?.items.forEach((i) =>
      i.suppliers.forEach((s) =>
        map.set(s.supplierId, {
          name: s.displayName,
          label: s.label,
          score: s.score,
        }),
      ),
    );
    return [...map.entries()];
  }, [request]);
  const eligible =
    request?.items.filter((i) =>
      i.suppliers.some((s) => s.supplierId === supplierId),
    ) || [];
  const save = async () => {
    const items = eligible
      .filter((i) => (quantities[i.requestItemId] || 0) > 0)
      .map((i) => ({
        requestItemId: i.requestItemId,
        quantity: quantities[i.requestItemId],
        unitPrice:
          i.suppliers.find((s) => s.supplierId === supplierId)?.unitPrice ??
          undefined,
      }));
    setError("");
    if (!requestId || !supplierId || !warehouseId || !items.length)
      return setError(
        "درخواست، تأمین‌کننده، زیرانبار و حداقل یک قلم را کامل کنید.",
      );
    if (
      items.some(
        (x) =>
          x.quantity >
          (eligible.find((i) => i.requestItemId === x.requestItemId)
            ?.remaining ?? 0),
      )
    )
      return setError("تعداد سفارش نمی‌تواند از باقیمانده درخواست بیشتر باشد.");
    if (deliveryMode === "TRANSPORT_SUPPLIER" && !transportSupplierId)
      return setError("تأمین‌کننده حمل را انتخاب کنید.");
    setBusy(true);
    try {
      await commerceApi.orders.create({
        requestId,
        supplierId,
        warehouseId,
        paymentMethod,
        deliveryMode,
        transportSupplierId:
          deliveryMode === "TRANSPORT_SUPPLIER"
            ? transportSupplierId
            : undefined,
        transportCost: transportCost ? Number(transportCost) : undefined,
        expectedDeliveryAt: expected || undefined,
        notes: notes || undefined,
        items,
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
      title="ثبت سفارش خرید"
      subtitle="فقط باقیمانده‌ی درخواست‌های تأییدشده قابل سفارش است."
      maxWidth="max-w-4xl"
      bodyClassName="max-h-[78vh] overflow-y-auto"
    >
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <select
            className={inputClass}
            value={requestId}
            onChange={(e) => {
              setRequestId(e.target.value);
              setSupplierId("");
              setQuantities({});
            }}
          >
            <option value="">انتخاب درخواست تأییدشده</option>
            {requests.map((r) => (
              <option key={r.id} value={r.id}>
                {r.number} — {r.requester.name}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={supplierId}
            onChange={(e) => {
              setSupplierId(e.target.value);
              setQuantities({});
            }}
            disabled={!request}
          >
            <option value="">انتخاب تأمین‌کننده کالایی</option>
            {supplierOptions.map(([id, s]) => (
              <option key={id} value={id}>
                {s.name}
                {s.label ? ` (${labelFa[s.label]})` : ""}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
          >
            <option value="">زیرانبار مقصد</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.number} — {w.name}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={paymentMethod}
            onChange={(e) => setPayment(e.target.value)}
          >
            <option value="CASH">نقدی</option>
            <option value="CREDIT">اعتباری</option>
          </select>
          <select
            className={inputClass}
            value={deliveryMode}
            onChange={(e) => setDelivery(e.target.value as DeliveryMode)}
          >
            <option value="SUPPLIER_DELIVERY">تحویل توسط فروشنده کالا</option>
            <option value="TRANSPORT_SUPPLIER">ارسال با تأمین‌کننده حمل</option>
          </select>
          <input
            className={inputClass}
            type="date"
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            aria-label="موعد تحویل"
          />
        </div>
        {deliveryMode === "TRANSPORT_SUPPLIER" && (
          <div className="grid gap-3 md:grid-cols-2">
            <select
              className={inputClass}
              value={transportSupplierId}
              onChange={(e) => setTransporter(e.target.value)}
            >
              <option value="">انتخاب تأمین‌کننده حمل</option>
              {transporters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName}
                </option>
              ))}
            </select>
            <input
              className={inputClass}
              type="number"
              min={0}
              value={transportCost}
              onChange={(e) => setTransportCost(e.target.value)}
              placeholder="هزینه حمل (ریال)"
            />
          </div>
        )}
        {supplierId && (
          <div className="space-y-2">
            <h4 className="text-sm font-black">
              اقلام قابل تأمین توسط فروشنده
            </h4>
            {eligible.map((i) => {
              const offer = i.suppliers.find(
                (s) => s.supplierId === supplierId,
              );
              return (
                <div
                  key={i.requestItemId}
                  className="grid items-center gap-2 rounded-xl border border-zinc-200 p-3 md:grid-cols-[1fr_150px_130px] dark:border-zinc-700"
                >
                  <div>
                    <b>{i.product.fullName}</b>
                    <div className="text-xs text-zinc-500">
                      باقیمانده {i.remaining.toLocaleString("fa-IR")} · قیمت
                      پیشنهادی {money(offer?.unitPrice)}
                    </div>
                  </div>
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    max={i.remaining}
                    value={quantities[i.requestItemId] || 0}
                    onChange={(e) =>
                      setQuantities((v) => ({
                        ...v,
                        [i.requestItemId]: Math.min(
                          i.remaining,
                          Math.max(0, Number(e.target.value)),
                        ),
                      }))
                    }
                  />
                  <span className="text-xs text-zinc-500">
                    حداکثر {i.remaining.toLocaleString("fa-IR")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <textarea
          className={`${inputClass} h-20 py-3`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="توضیحات سفارش"
        />
        {error && (
          <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
            {error}
          </p>
        )}
        <button
          className={`${buttonPrimary} w-full`}
          disabled={busy}
          onClick={save}
        >
          {busy ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <Check size={18} />
          )}
          ثبت سفارش
        </button>
      </div>
    </Modal>
  );
}

function OrderDetail({
  order,
  canUpdate,
  onClose,
  onChanged,
  showError,
}: {
  order: PurchaseOrder | null;
  canUpdate: boolean;
  onClose: () => void;
  onChanged: () => void;
  showError: (m: string) => void;
}) {
  const canReadPricing = usePermission("read", "pricing");
  const [note, setNote] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPrices(
      Object.fromEntries(
        order?.items?.map((i) => [i.id, i.unitPrice?.toString() || ""]) || [],
      ),
    );
    setNote("");
  }, [order]);
  const transition = async (status: PurchaseOrderStatus) => {
    if (!order) return;
    setBusy(true);
    try {
      const payload: any = { status, note: note || undefined };
      if (status === "PURCHASED")
        payload.prices = order.items?.map((i) => ({
          itemId: i.id,
          unitPrice: Number(prices[i.id]),
        }));
      await commerceApi.orders.changeStatus(order.id, payload);
      onChanged();
    } catch (e) {
      showError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={`سفارش ${order?.number || ""}`}
      subtitle={order ? `${order.supplierName} · ${order.warehouse.name}` : ""}
      maxWidth="max-w-4xl"
      bodyClassName="max-h-[78vh] overflow-y-auto"
    >
      {order && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass[order.status]}`}
            >
              {orderStatusFa[order.status]}
            </span>
            {order.supplier?.label && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${labelClass[order.supplier.label]}`}
              >
                لیبل {labelFa[order.supplier.label]}
              </span>
            )}
            <span className="text-sm text-zinc-500">
              <Truck className="ml-1 inline" size={15} />
              {order.deliveryMode === "SUPPLIER_DELIVERY"
                ? "تحویل فروشنده"
                : "حمل مستقل"}
            </span>
          </div>
          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-700">
            {order.items?.map((i) => (
              <div
                key={i.id}
                className="grid items-center gap-2 p-3 md:grid-cols-[1fr_110px_200px]"
              >
                <div>
                  <b>{i.product.fullName}</b>
                  <div className="text-xs text-zinc-500">
                    {i.product.code} · دریافت {i.receivedQuantity} از{" "}
                    {i.quantity}
                  </div>
                </div>
                <span>{i.quantity.toLocaleString("fa-IR")} عدد</span>
                {order.status === "FOLLOW_UP" && canUpdate ? (
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={prices[i.id] || ""}
                    onChange={(e) =>
                      setPrices((v) => ({ ...v, [i.id]: e.target.value }))
                    }
                    placeholder="قیمت واحد خرید"
                  />
                ) : (
                  <b>{money(i.unitPrice)}</b>
                )}
              </div>
            ))}
          </div>
          {order.statusLogs && (
            <div className="rounded-xl bg-zinc-50 p-3 text-xs dark:bg-zinc-800">
              {order.statusLogs.map((l) => (
                <div key={l.id} className="py-1">
                  {orderStatusFa[l.toStatus]} · {faDate(l.createdAt)}{" "}
                  {l.note && `— ${l.note}`}
                </div>
              ))}
            </div>
          )}
          {(order.status === "PURCHASED" || order.status === "FINALIZED") &&
            canReadPricing && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900 sm:flex-row sm:items-center dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200">
                <span>
                  قیمت خرید اقلام ثبت شده است. کالاهایی که قیمت خریدشان تغییر
                  کرده، خودکار وارد صف بازبینی قیمت شده‌اند.
                </span>
                <Link
                  href="/dashboard/commerce/pricing"
                  className={buttonPrimary}
                >
                  مشاهده صف قیمت‌گذاری
                </Link>
              </div>
            )}
          {canUpdate &&
            (order.status === "INITIAL" || order.status === "FOLLOW_UP") && (
              <div className="space-y-3 border-t pt-4 dark:border-zinc-800">
                <input
                  className={inputClass}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="یادداشت تغییر وضعیت"
                />
                <div className="flex flex-wrap gap-2">
                  {order.status === "INITIAL" && (
                    <button
                      className={buttonPrimary}
                      disabled={busy}
                      onClick={() => transition("FOLLOW_UP")}
                    >
                      شروع پیگیری
                    </button>
                  )}
                  {order.status === "FOLLOW_UP" && (
                    <button
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"
                      disabled={
                        busy ||
                        order.items?.some(
                          (i) =>
                            prices[i.id] === "" ||
                            !Number.isFinite(Number(prices[i.id])) ||
                            Number(prices[i.id]) < 0,
                        )
                      }
                      onClick={() => transition("PURCHASED")}
                    >
                      ثبت خرید و ارسال به انبار
                    </button>
                  )}
                  <button
                    className={buttonSecondary}
                    disabled={busy}
                    onClick={() => transition("CANCELLED")}
                  >
                    لغو سفارش
                  </button>
                </div>
              </div>
            )}
        </div>
      )}
    </Modal>
  );
}
