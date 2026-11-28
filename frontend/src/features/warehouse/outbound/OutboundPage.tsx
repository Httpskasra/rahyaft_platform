"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Eye,
  Loader2,
  PackageCheck,
  Plus,
  Search,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import { commerceApi, type Product, type Supplier } from "@/lib/api/commerce";
import { customersApi, type Customer } from "@/lib/api/customers";
import {
  warehouseApi,
  type Availability,
  type DeliveryType,
  type DispatchStatus,
  type OutboundDispatch,
  type OutboundRequest,
  type OutboundRequestStatus,
} from "@/lib/api/warehouse";
import {
  dispatchFa,
  errorMessage,
  faDate,
  outboundFa,
  statusClass,
} from "../constants";
import {
  Empty,
  Header,
  inputClass,
  Loading,
  primary,
  secondary,
} from "../components/WarehouseShell";

type Line = { key: string; productId: string; quantity: number };
const line = (): Line => ({
  key: crypto.randomUUID(),
  productId: "",
  quantity: 1,
});
const customerName = (c?: Customer | null) =>
  c
    ? (c.type === "ORGANIZATION"
        ? c.organizationName
        : [c.firstName, c.lastName].filter(Boolean).join(" ")) ||
      "مشتری بدون نام"
    : "بدون مشتری";

export default function OutboundPage() {
  const canCreate = usePermission("create", "warehouse-outbound");
  const canAllocate = usePermission("allocate", "warehouse-outbound");
  const canProcess = usePermission("process", "warehouse-outbound");
  const canProducts = usePermission("read", "products");
  const canCustomers = usePermission("read", "customers");
  const canSuppliers = usePermission("read", "suppliers");
  const { toasts, show } = useToast();
  const [mode, setMode] = useState<"requests" | "dispatches">(
    canAllocate || canCreate ? "requests" : "dispatches",
  );
  const [requests, setRequests] = useState<OutboundRequest[]>([]);
  const [dispatches, setDispatches] = useState<OutboundDispatch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transporters, setTransporters] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [requestStatus, setRequestStatus] = useState<
    OutboundRequestStatus | ""
  >("");
  const [dispatchStatus, setDispatchStatus] = useState<DispatchStatus | "">("");
  const [creating, setCreating] = useState(false);
  const [request, setRequest] = useState<OutboundRequest | null>(null);
  const [dispatch, setDispatch] = useState<OutboundDispatch | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === "requests" && canAllocate)
        setRequests(
          (
            await warehouseApi.outbound.list({
              search,
              status: requestStatus,
              limit: 100,
            })
          ).data.items,
        );
      if (mode === "dispatches" && canProcess)
        setDispatches(
          (
            await warehouseApi.outbound.dispatches({
              search,
              status: dispatchStatus,
              limit: 100,
            })
          ).data.items,
        );
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [
    canAllocate,
    canProcess,
    dispatchStatus,
    mode,
    requestStatus,
    search,
    show,
  ]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);
  useEffect(() => {
    if (canProducts)
      commerceApi.products
        .all()
        .then(setProducts)
        .catch(() => undefined);
    if (canCustomers)
      customersApi
        .findAll({ pageSize: 100, status: "ACTIVE" })
        .then((r) => setCustomers(r.data.items))
        .catch(() => undefined);
    if (canSuppliers)
      commerceApi.suppliers
        .all({ kind: "TRANSPORT" })
        .then(setTransporters)
        .catch(() => undefined);
  }, [canCustomers, canProducts, canSuppliers]);
  const openRequest = async (id: string) => {
    try {
      setRequest((await warehouseApi.outbound.get(id)).data);
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  const openDispatch = async (id: string) => {
    try {
      setDispatch((await warehouseApi.outbound.dispatch(id)).data);
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  const cancel = async () => {
    if (
      !request ||
      !confirm("درخواست خروج لغو شود؟ تخصیص‌های در جریان نیز لغو می‌شوند.")
    )
      return;
    try {
      await warehouseApi.outbound.cancel(request.id);
      show("success", "درخواست خروج لغو شد");
      setRequest(null);
      void load();
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  return (
    <>
      <Header
        title="خروج کالا"
        description="مدیر موجودی آزاد را به زیرانبارها تخصیص می‌دهد؛ انباردار پس از تأیید، ویدئوی بازرسی و اطلاعات تحویل را ثبت می‌کند."
        action={
          canCreate ? (
            <button className={primary} onClick={() => setCreating(true)}>
              <Plus size={17} />
              درخواست خروج
            </button>
          ) : undefined
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
          {(canAllocate || canCreate) && (
            <button
              className={`rounded-lg px-4 py-2 text-sm font-bold ${mode === "requests" ? "bg-white shadow dark:bg-zinc-900" : "text-zinc-500"}`}
              onClick={() => setMode("requests")}
            >
              درخواست‌ها و تخصیص
            </button>
          )}
          {canProcess && (
            <button
              className={`rounded-lg px-4 py-2 text-sm font-bold ${mode === "dispatches" ? "bg-white shadow dark:bg-zinc-900" : "text-zinc-500"}`}
              onClick={() => setMode("dispatches")}
            >
              ماموریت‌های انبار من
            </button>
          )}
        </div>
        <div className="flex min-w-[300px] gap-2">
          <label className="relative flex-1">
            <Search
              className="absolute right-3 top-3 text-zinc-400"
              size={17}
            />
            <input
              className={`${inputClass} pr-10`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="شماره یا کالا"
            />
          </label>
          {mode === "requests" ? (
            <select
              className={inputClass}
              value={requestStatus}
              onChange={(e) =>
                setRequestStatus(e.target.value as OutboundRequestStatus | "")
              }
            >
              <option value="">همه وضعیت‌ها</option>
              {Object.entries(outboundFa).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          ) : (
            <select
              className={inputClass}
              value={dispatchStatus}
              onChange={(e) =>
                setDispatchStatus(e.target.value as DispatchStatus | "")
              }
            >
              <option value="">همه وضعیت‌ها</option>
              {Object.entries(dispatchFa).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {loading ? (
        <Loading />
      ) : mode === "requests" ? (
        requests.length === 0 ? (
          <Empty text="درخواست خروجی پیدا نشد." />
        ) : (
          <RequestList rows={requests} onOpen={openRequest} />
        )
      ) : dispatches.length === 0 ? (
        <Empty text="ماموریت خروجی برای انبار شما وجود ندارد." />
      ) : (
        <DispatchList rows={dispatches} onOpen={openDispatch} />
      )}
      <CreateRequest
        open={creating}
        products={products}
        customers={customers}
        canProducts={canProducts}
        onClose={() => setCreating(false)}
        onSaved={() => {
          setCreating(false);
          show("success", "درخواست خروج ثبت شد");
          void load();
        }}
      />
      <RequestDetail
        value={request}
        onClose={() => setRequest(null)}
        onSaved={() => {
          setRequest(null);
          void load();
        }}
        onCancel={cancel}
      />
      <DispatchDetail
        value={dispatch}
        transporters={transporters}
        canSuppliers={canSuppliers}
        onClose={() => setDispatch(null)}
        onSaved={() => {
          setDispatch(null);
          void load();
        }}
        show={show}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}

function RequestList({
  rows,
  onOpen,
}: {
  rows: OutboundRequest[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {rows.map((r) => (
        <button
          key={r.id}
          onClick={() => onOpen(r.id)}
          className="grid items-center gap-3 rounded-2xl border bg-white p-4 text-right md:grid-cols-[1fr_200px_150px_120px_25px] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div>
            <b>{r.number}</b>
            <div className="text-xs text-zinc-500">
              سفارش فروش: {r.saleOrderNumber ?? "خودکار"} •{" "}
              {faDate(r.createdAt)}
            </div>
          </div>
          <span className="text-sm">{customerName(r.customer)}</span>
          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass[r.status]}`}
          >
            {outboundFa[r.status]}
          </span>
          <span className="text-xs">
            {r._count?.items ?? r.items?.length ?? 0} قلم
          </span>
          <Eye size={17} />
        </button>
      ))}
    </div>
  );
}
function DispatchList({
  rows,
  onOpen,
}: {
  rows: OutboundDispatch[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {rows.map((d) => (
        <button
          key={d.id}
          onClick={() => onOpen(d.id)}
          className="grid items-center gap-3 rounded-2xl border bg-white p-4 text-right md:grid-cols-[1fr_1fr_170px_100px_25px] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div>
            <b>{d.request.number}</b>
            <div className="text-xs text-zinc-500">
              {d.warehouse.name} • {faDate(d.createdAt)}
            </div>
          </div>
          <span className="text-sm">{customerName(d.request.customer)}</span>
          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass[d.status]}`}
          >
            {dispatchFa[d.status]}
          </span>
          <span className="text-xs">{d.lines.length} قلم</span>
          <Eye size={17} />
        </button>
      ))}
    </div>
  );
}

function CreateRequest({
  open,
  products,
  customers,
  canProducts,
  onClose,
  onSaved,
}: {
  open: boolean;
  products: Product[];
  customers: Customer[];
  canProducts: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [customerId, setCustomerId] = useState("");
  const [saleOrder, setSaleOrder] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([line()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    if (lines.some((l) => !l.productId || l.quantity < 1))
      return setError("حداقل یک کالای معتبر وارد کنید.");
    if (new Set(lines.map((l) => l.productId)).size !== lines.length)
      return setError("کالای تکراری مجاز نیست.");
    setBusy(true);
    try {
      await warehouseApi.outbound.create({
        customerId: customerId || undefined,
        saleOrderNumber: saleOrder || undefined,
        notes: notes || undefined,
        items: lines.map(({ productId, quantity }) => ({
          productId,
          quantity,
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
      title="درخواست خروج کالا"
      subtitle="این درخواست پس از ثبت باید بر اساس موجودی آزاد بین انبارها تخصیص یابد."
      maxWidth="max-w-3xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          className={inputClass}
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
        >
          <option value="">بدون مشتری مشخص</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {customerName(c)}
            </option>
          ))}
        </select>
        <input
          className={inputClass}
          value={saleOrder}
          onChange={(e) => setSaleOrder(e.target.value)}
          placeholder="شماره سفارش فروش (اختیاری)"
        />
      </div>
      <div className="mt-4 space-y-2">
        {lines.map((l) => (
          <div key={l.key} className="grid grid-cols-[1fr_120px_36px] gap-2">
            <select
              className={inputClass}
              disabled={!canProducts}
              value={l.productId}
              onChange={(e) =>
                setLines((v) =>
                  v.map((x) =>
                    x.key === l.key ? { ...x, productId: e.target.value } : x,
                  ),
                )
              }
            >
              <option value="">انتخاب کالا</option>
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
              value={l.quantity}
              onChange={(e) =>
                setLines((v) =>
                  v.map((x) =>
                    x.key === l.key
                      ? { ...x, quantity: Number(e.target.value) }
                      : x,
                  ),
                )
              }
            />
            <button
              disabled={lines.length === 1}
              onClick={() => setLines((v) => v.filter((x) => x.key !== l.key))}
              className="text-rose-500 disabled:opacity-30"
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      <button
        className={`${secondary} mt-2`}
        onClick={() => setLines((v) => [...v, line()])}
      >
        <Plus size={16} />
        قلم جدید
      </button>
      {!canProducts && (
        <p className="mt-2 text-xs text-amber-700">
          برای انتخاب کالا، مجوز خواندن محصولات لازم است.
        </p>
      )}
      <textarea
        className={`${inputClass} mt-3 h-20 py-3`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="توضیحات"
      />
      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        className={`${primary} mt-4 w-full`}
        disabled={busy || !canProducts}
        onClick={() => void save()}
      >
        {busy && <Loader2 className="animate-spin" size={17} />}ثبت درخواست
      </button>
    </Modal>
  );
}

function RequestDetail({
  value,
  onClose,
  onSaved,
  onCancel,
}: {
  value: OutboundRequest | null;
  onClose: () => void;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (value?.status !== "CANCELLED" && value?.status !== "COMPLETED")
      warehouseApi.outbound
        .availability(value!.id)
        .then((r) => setAvailability(r.data))
        .catch((e) => setError(errorMessage(e)));
    else setAvailability([]);
  }, [value]);
  const warehouses = useMemo(() => {
    const map = new Map<string, { id: string; name: string; number: string }>();
    availability.forEach((a) =>
      a.warehouses.forEach((w) => map.set(w.warehouse.id, w.warehouse)),
    );
    return [...map.values()];
  }, [availability]);
  const allocate = async () => {
    if (!value || !warehouseId) return;
    const lines = availability
      .map((a) => ({
        productId: a.product.id,
        quantity: Number(quantities[a.product.id] || 0),
      }))
      .filter((l) => l.quantity > 0);
    if (!lines.length) return setError("حداقل یک مقدار برای تخصیص وارد کنید.");
    setBusy(true);
    try {
      await warehouseApi.outbound.allocate(value.id, { warehouseId, lines });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={!!value}
      onClose={onClose}
      title={`درخواست ${value?.number ?? ""}`}
      subtitle={
        value
          ? `${outboundFa[value.status]} • ${customerName(value.customer)}`
          : undefined
      }
      maxWidth="max-w-5xl"
    >
      {value && (
        <div className="space-y-4">
          <div className="divide-y rounded-xl border dark:divide-zinc-700 dark:border-zinc-700">
            {value.items?.map((i) => (
              <div key={i.id} className="flex justify-between p-3 text-sm">
                <span>
                  {i.product.code} — {i.product.fullName}
                </span>
                <b>{i.quantity.toLocaleString("fa-IR")}</b>
              </div>
            ))}
          </div>
          {value.dispatches?.length ? (
            <div>
              <h4 className="mb-2 font-bold">تخصیص‌های ایجادشده</h4>
              {value.dispatches.map((d) => (
                <div
                  key={d.id}
                  className="mb-2 flex justify-between rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-800"
                >
                  <span>
                    {d.warehouse.name} •{" "}
                    {d.lines
                      .map((l) => `${l.product.code}: ${l.quantity}`)
                      .join("، ")}
                  </span>
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${statusClass[d.status]}`}
                  >
                    {dispatchFa[d.status]}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          {availability.length > 0 && (
            <div className="space-y-3 border-t pt-4 dark:border-zinc-800">
              <h4 className="font-bold">تخصیص از موجودی آزاد</h4>
              <select
                className={inputClass}
                value={warehouseId}
                onChange={(e) => {
                  setWarehouseId(e.target.value);
                  setQuantities({});
                }}
              >
                <option value="">انتخاب زیرانبار</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.number} — {w.name}
                  </option>
                ))}
              </select>
              {warehouseId &&
                availability.map((a) => {
                  const stock = a.warehouses.find(
                    (w) => w.warehouse.id === warehouseId,
                  );
                  const max = Math.min(a.remaining, stock?.free ?? 0);
                  return (
                    <div
                      key={a.product.id}
                      className="grid items-center gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_200px_130px] dark:border-zinc-700"
                    >
                      <span>
                        {a.product.code} — {a.product.fullName}
                      </span>
                      <small>
                        باقیمانده {a.remaining} • آزاد {stock?.free ?? 0}
                      </small>
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        max={max}
                        value={quantities[a.product.id] ?? ""}
                        onChange={(e) =>
                          setQuantities((v) => ({
                            ...v,
                            [a.product.id]: String(
                              Math.min(
                                max,
                                Math.max(0, Number(e.target.value)),
                              ),
                            ),
                          }))
                        }
                      />
                    </div>
                  );
                })}
              <button
                className={primary}
                disabled={busy || !warehouseId}
                onClick={() => void allocate()}
              >
                {busy && <Loader2 className="animate-spin" size={17} />}ارسال
                ماموریت به انباردار
              </button>
            </div>
          )}
          {error && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          {value.status !== "COMPLETED" && value.status !== "CANCELLED" && (
            <button
              className="rounded-xl bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700"
              onClick={onCancel}
            >
              <X className="inline" size={16} /> لغو درخواست
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}

function DispatchDetail({
  value,
  transporters,
  canSuppliers,
  onClose,
  onSaved,
  show,
}: {
  value: OutboundDispatch | null;
  transporters: Supplier[];
  canSuppliers: boolean;
  onClose: () => void;
  onSaved: () => void;
  show: (type: "success" | "error", message: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("IN_PERSON");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [transportSupplierId, setTransportSupplierId] = useState("");
  const [transportNote, setTransportNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (type: "approve" | "reject" | "ready" | "deliver") => {
    if (!value) return;
    setBusy(true);
    setError("");
    try {
      if (type === "approve") await warehouseApi.outbound.approve(value.id);
      if (type === "reject")
        await warehouseApi.outbound.reject(value.id, reason);
      if (type === "ready") {
        if (video) await warehouseApi.outbound.uploadVideo(value.id, video);
        await warehouseApi.outbound.ready(value.id, {
          deliveryType,
          receiverName:
            deliveryType === "IN_PERSON"
              ? receiverName || undefined
              : undefined,
          receiverPhone:
            deliveryType === "IN_PERSON" ? receiverPhone : undefined,
          transportSupplierId:
            deliveryType === "FREIGHT" ? transportSupplierId : undefined,
          transportNote:
            deliveryType === "INTERNAL_TRANSPORT" || deliveryType === "FREIGHT"
              ? transportNote || undefined
              : undefined,
        });
      }
      if (type === "deliver") await warehouseApi.outbound.deliver(value.id);
      show(
        "success",
        type === "ready"
          ? "موجودی با FEFO کسر و محموله آماده تحویل شد"
          : type === "deliver"
            ? "تحویل نهایی ثبت شد"
            : "وضعیت ماموریت به‌روزرسانی شد",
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
      open={!!value}
      onClose={onClose}
      title={`ماموریت ${value?.request.number ?? ""}`}
      subtitle={
        value
          ? `${value.warehouse.name} • ${dispatchFa[value.status]}`
          : undefined
      }
      maxWidth="max-w-4xl"
    >
      {value && (
        <div className="space-y-4">
          <div className="divide-y rounded-xl border dark:divide-zinc-700 dark:border-zinc-700">
            {value.lines.map((l) => (
              <div key={l.id} className="flex justify-between p-3 text-sm">
                <span>
                  {l.product.code} — {l.product.fullName}
                </span>
                <b>{l.quantity.toLocaleString("fa-IR")}</b>
              </div>
            ))}
          </div>
          {value.rejectReason && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              علت رد: {value.rejectReason}
            </p>
          )}
          {value.status === "PENDING_KEEPER" && (
            <>
              <input
                className={inputClass}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="علت رد (حداقل دو حرف)"
              />
              <div className="flex gap-2">
                <button
                  className={primary}
                  disabled={busy}
                  onClick={() => void act("approve")}
                >
                  <Check size={16} />
                  پذیرش و شروع آماده‌سازی
                </button>
                <button
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
                  disabled={busy || reason.trim().length < 2}
                  onClick={() => void act("reject")}
                >
                  <X size={16} className="inline" /> رد ماموریت
                </button>
              </div>
            </>
          )}
          {value.status === "PREPARING" && (
            <div className="space-y-3">
              <label className="block rounded-xl border border-dashed p-4 text-sm dark:border-zinc-700">
                <b>ویدئوی بازرسی محموله</b>
                <small className="mt-1 block text-zinc-500">
                  MP4، WebM یا MOV تا سقف ۵۰ مگابایت؛ ثبت آن پیش از خروج الزامی
                  است.
                </small>
                <input
                  className="mt-3 block"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => setVideo(e.target.files?.[0] ?? null)}
                />
              </label>
              {value.videoOriginalName && (
                <p className="text-xs text-emerald-700">
                  <PackageCheck className="inline" size={15} /> ویدئو ثبت شده:{" "}
                  {value.videoOriginalName}
                </p>
              )}
              <select
                className={inputClass}
                value={deliveryType}
                onChange={(e) =>
                  setDeliveryType(e.target.value as DeliveryType)
                }
              >
                <option value="IN_PERSON">تحویل حضوری</option>
                <option value="INTERNAL_TRANSPORT">حمل داخلی شرکت</option>
                <option value="FREIGHT">باربری / تأمین‌کننده حمل</option>
              </select>
              {deliveryType === "IN_PERSON" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    className={inputClass}
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    placeholder="نام گیرنده"
                  />
                  <input
                    className={inputClass}
                    value={receiverPhone}
                    onChange={(e) => setReceiverPhone(e.target.value)}
                    placeholder="شماره گیرنده (الزامی)"
                  />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {deliveryType === "FREIGHT" && (
                    <select
                      className={inputClass}
                      disabled={!canSuppliers}
                      value={transportSupplierId}
                      onChange={(e) => setTransportSupplierId(e.target.value)}
                    >
                      <option value="">انتخاب تأمین‌کننده حمل</option>
                      {transporters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.displayName}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    className={inputClass}
                    value={transportNote}
                    onChange={(e) => setTransportNote(e.target.value)}
                    placeholder="مشخصات وسیله/بارنامه/توضیحات"
                  />
                </div>
              )}
              <button
                className={`${primary} w-full`}
                disabled={
                  busy ||
                  (!video && !value.videoStorageKey) ||
                  (deliveryType === "IN_PERSON" && !receiverPhone.trim()) ||
                  (deliveryType === "FREIGHT" && !transportSupplierId)
                }
                onClick={() => void act("ready")}
              >
                <Upload size={16} />
                ثبت خروج و آماده تحویل
              </button>
            </div>
          )}
          {value.status === "READY_FOR_DELIVERY" && (
            <button
              className={`${primary} w-full`}
              disabled={busy}
              onClick={() => void act("deliver")}
            >
              <Truck size={16} />
              ثبت تحویل نهایی
            </button>
          )}
          {error && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
