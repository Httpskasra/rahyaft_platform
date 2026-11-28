"use client";
/* eslint-disable react-hooks/exhaustive-deps, react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import { Loader2, PackageCheck, Plus, Trash2 } from "lucide-react";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import { commerceApi, type Product } from "@/lib/api/commerce";
import {
  warehouseApi,
  type IncomingOrder,
  type Warehouse,
} from "@/lib/api/warehouse";
import { errorMessage } from "../constants";
import {
  Empty,
  Header,
  inputClass,
  Loading,
  primary,
  secondary,
} from "../components/WarehouseShell";
type Line = {
  key: string;
  productId: string;
  lotNumber: string;
  serials: string;
  quantity: number;
  manufactureDate: string;
  expiryDate: string;
};
const blank = (productId = ""): Line => ({
  key: crypto.randomUUID(),
  productId,
  lotNumber: "",
  serials: "",
  quantity: 1,
  manufactureDate: "",
  expiryDate: "",
});
export default function ReceiptsPage() {
  const canCreate = usePermission("create", "warehouse-receipts");
  const canReadProducts = usePermission("read", "products");
  const { toasts, show } = useToast();
  const [orders, setOrders] = useState<IncomingOrder[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderId, setOrderId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [manual, setManual] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      const [o, w] = await Promise.all([
        warehouseApi.receipts.incoming(),
        warehouseApi.warehouses.mine(),
      ]);
      setOrders(o.data);
      setWarehouses(w.data);
      if (canReadProducts) setProducts(await commerceApi.products.all());
    } catch (e) {
      show("error", errorMessage(e, "دریافت سفارش‌های ورودی ناموفق بود"));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const order = orders.find((o) => o.id === orderId);
  useEffect(() => {
    if (!order) return;
    setWarehouseId(order.warehouseId);
    setLines(
      order.items
        .filter((i) => i.quantity > i.receivedQuantity)
        .map((i) => ({
          ...blank(i.productId),
          quantity: i.quantity - i.receivedQuantity,
        })),
    );
  }, [order]);
  const productById = useMemo(
    () =>
      new Map(
        [
          ...products,
          ...(order?.items.map((i) => i.product as Product) || []),
        ].map((p) => [p.id, p]),
      ),
    [products, order],
  );
  const save = async () => {
    if (
      !warehouseId ||
      !lines.length ||
      lines.some((l) => !l.productId || !l.lotNumber.trim())
    )
      return show("error", "انبار، کالا و Lot همه ردیف‌ها الزامی است.");
    const payloadLines = lines.map((l) => {
      const p = productById.get(l.productId);
      const serialNumbers = l.serials
        .split(/[\n,،]/)
        .map((x) => x.trim())
        .filter(Boolean);
      return {
        productId: l.productId,
        lotNumber: l.lotNumber.trim(),
        serialNumbers: serialNumbers.length ? serialNumbers : undefined,
        quantity: p?.trackSerial ? undefined : l.quantity,
        manufactureDate: l.manufactureDate || undefined,
        expiryDate: l.expiryDate || undefined,
      };
    });
    setBusy(true);
    try {
      const r = await warehouseApi.receipts.create({
        warehouseId,
        purchaseOrderId: manual ? undefined : orderId || undefined,
        notes: notes || undefined,
        lines: payloadLines,
      });
      show(
        "success",
        r.data.orderFinalized
          ? "ورود ثبت و سفارش نهایی شد"
          : "ورود کالا و سند انبار ثبت شد",
      );
      setOrderId("");
      setLines([]);
      setNotes("");
      await load();
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  if (loading) return <Loading />;
  return (
    <>
      <Header
        title="ورود کالا"
        description="ورود سفارش خرید می‌تواند جزئی باشد؛ با دریافت کامل، سفارش به‌صورت خودکار نهایی می‌شود."
        action={
          canCreate ? (
            <button
              className={secondary}
              onClick={() => {
                setManual((v) => !v);
                setOrderId("");
                setWarehouseId("");
                setLines(manual ? [] : [blank()]);
              }}
            >
              <Plus size={16} />
              {manual ? "ورود از سفارش" : "ورود مستقل"}
            </button>
          ) : undefined
        }
      />
      {orders.length === 0 && !manual ? (
        <Empty text="سفارش خریداری‌شده‌ای در انتظار ورود نیست." />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid gap-3 md:grid-cols-2">
            {!manual && (
              <select
                className={inputClass}
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
              >
                <option value="">انتخاب سفارش خرید</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.number} — {o.supplierName} — {o.warehouse.name}
                  </option>
                ))}
              </select>
            )}
            <select
              className={inputClass}
              value={warehouseId}
              disabled={!manual && !!order}
              onChange={(e) => setWarehouseId(e.target.value)}
            >
              <option value="">زیرانبار مقصد</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.number} — {w.name}
                  {w.isLocked ? " (قفل انبارگردانی)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-5 space-y-3">
          {lines.map((l) => {
              const p = productById.get(l.productId);
              return (
                <div
                  key={l.key}
                  className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700"
                >
                  <div className="grid gap-2 md:grid-cols-[1fr_1fr_110px_36px]">
                    {manual ? (
                      <select
                        className={inputClass}
                        value={l.productId}
                        onChange={(e) =>
                          setLines((v) =>
                            v.map((x) =>
                              x.key === l.key
                                ? { ...x, productId: e.target.value }
                                : x,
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
                    ) : (
                      <div className="px-2 py-3 text-sm">
                        <b>{p?.fullName}</b>
                        <div className="text-xs text-zinc-500">{p?.code}</div>
                      </div>
                    )}
                    <input
                      className={inputClass}
                      value={l.lotNumber}
                      onChange={(e) =>
                        setLines((v) =>
                          v.map((x) =>
                            x.key === l.key
                              ? { ...x, lotNumber: e.target.value }
                              : x,
                          ),
                        )
                      }
                      placeholder="شماره Lot"
                    />
                    {p?.trackSerial ? (
                      <span className="py-3 text-xs text-indigo-600">
                        کالای سریالی
                      </span>
                    ) : (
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
                    )}
                    <button
                      disabled={!manual && lines.length === 1}
                      onClick={() =>
                        setLines((v) => v.filter((x) => x.key !== l.key))
                      }
                      className="text-rose-500"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                  {p?.trackSerial && (
                    <textarea
                      className={`${inputClass} mt-2 h-20 py-2`}
                      value={l.serials}
                      onChange={(e) =>
                        setLines((v) =>
                          v.map((x) =>
                            x.key === l.key
                              ? { ...x, serials: e.target.value }
                              : x,
                          ),
                        )
                      }
                      placeholder="شماره سریال‌ها؛ هر سریال در یک خط"
                    />
                  )}
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    <label className="text-xs">
                      تاریخ تولید
                      <input
                        className={`${inputClass} mt-1`}
                        type="date"
                        value={l.manufactureDate}
                        onChange={(e) =>
                          setLines((v) =>
                            v.map((x) =>
                              x.key === l.key
                                ? { ...x, manufactureDate: e.target.value }
                                : x,
                            ),
                          )
                        }
                      />
                    </label>
                    <label className="text-xs">
                      تاریخ انقضا
                      <input
                        className={`${inputClass} mt-1`}
                        type="date"
                        value={l.expiryDate}
                        onChange={(e) =>
                          setLines((v) =>
                            v.map((x) =>
                              x.key === l.key
                                ? { ...x, expiryDate: e.target.value }
                                : x,
                            ),
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
          {manual && (
            <button
              className={`${secondary} mt-3`}
              onClick={() => setLines((v) => [...v, blank()])}
            >
              <Plus size={16} />
              ردیف جدید
            </button>
          )}
          <textarea
            className={`${inputClass} mt-4 h-20 py-3`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="توضیحات سند ورود"
          />
          <button
            className={`${primary} mt-4 w-full`}
            disabled={!canCreate || busy || (!manual && !orderId)}
            onClick={save}
          >
            {busy ? (
              <Loader2 className="animate-spin" size={17} />
            ) : (
              <PackageCheck size={17} />
            )}
            ثبت ورود و صدور سند
          </button>
        </div>
      )}
      <ToastViewport toasts={toasts} />
    </>
  );
}
