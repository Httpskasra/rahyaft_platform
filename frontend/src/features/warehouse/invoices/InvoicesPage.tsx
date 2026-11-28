"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, FileText, Printer, Search } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useToast } from "@/hooks/useToast";
import { warehouseApi, type InvoiceType, type Warehouse, type WarehouseInvoice } from "@/lib/api/warehouse";
import { errorMessage, faDate, invoiceFa } from "../constants";
import { Empty, Header, inputClass, Loading, secondary } from "../components/WarehouseShell";

export default function InvoicesPage() {
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<WarehouseInvoice[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selected, setSelected] = useState<WarehouseInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<InvoiceType | "">("");
  const [warehouseId, setWarehouseId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await warehouseApi.invoices.list({ search, type, warehouseId, limit: 100 });
      setRows(response.data.items);
    } catch (error) {
      show("error", errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [search, show, type, warehouseId]);

  useEffect(() => { const timer = setTimeout(() => void load(), 200); return () => clearTimeout(timer); }, [load]);
  useEffect(() => { warehouseApi.warehouses.list().then((r) => setWarehouses(r.data)).catch(() => undefined); }, []);

  const open = async (id: string) => {
    try { setSelected((await warehouseApi.invoices.get(id)).data); }
    catch (error) { show("error", errorMessage(error)); }
  };
  const print = async (id: string) => {
    try {
      const html = (await warehouseApi.invoices.print(id)).data;
      const popup = window.open("", "_blank", "noopener,noreferrer");
      if (!popup) throw new Error("مرورگر پنجره چاپ را مسدود کرده است.");
      popup.document.open(); popup.document.write(html); popup.document.close();
    } catch (error) { show("error", errorMessage(error, error instanceof Error ? error.message : undefined)); }
  };

  return <>
    <Header title="اسناد انبار" description="اسناد ورود، انتقال، خروج و تعدیل انبارگردانی؛ هر سند از عملیات قطعی سیستم ساخته می‌شود." />
    <div className="grid gap-3 rounded-2xl border bg-white p-4 md:grid-cols-[1fr_220px_220px] dark:border-zinc-800 dark:bg-zinc-900">
      <label className="relative"><Search className="absolute right-3 top-3 text-zinc-400" size={17}/><input className={`${inputClass} pr-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="شماره سند یا مرجع"/></label>
      <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as InvoiceType | "")}><option value="">همه انواع سند</option>{Object.entries(invoiceFa).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      <select className={inputClass} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}><option value="">همه انبارها</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.number} — {w.name}</option>)}</select>
    </div>
    {loading ? <Loading/> : rows.length === 0 ? <Empty text="سندی پیدا نشد."/> : <div className="grid gap-3">{rows.map((row) => <div key={row.id} className="grid items-center gap-3 rounded-2xl border bg-white p-4 md:grid-cols-[1fr_180px_1fr_140px_90px] dark:border-zinc-800 dark:bg-zinc-900"><div><b>{row.number}</b><div className="text-xs text-zinc-500">{faDate(row.issuedAt)}</div></div><span className="w-fit rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">{invoiceFa[row.type]}</span><span className="text-sm">{row.warehouse.name}{row.counterWarehouse ? ` ← ${row.counterWarehouse.name}` : ""}</span><span className="text-xs text-zinc-500">{row.lines.length} ردیف</span><div className="flex gap-2"><button onClick={() => void open(row.id)} aria-label="جزئیات"><Eye size={18}/></button><button onClick={() => void print(row.id)} aria-label="چاپ"><Printer size={18}/></button></div></div>)}</div>}
    <Modal open={!!selected} onClose={() => setSelected(null)} title={`سند ${selected?.number ?? ""}`} subtitle={selected ? `${invoiceFa[selected.type]} • ${faDate(selected.issuedAt)}` : undefined} maxWidth="max-w-4xl">{selected && <div className="space-y-4"><div className="grid gap-3 rounded-xl bg-zinc-50 p-4 text-sm sm:grid-cols-2 dark:bg-zinc-800"><span>انبار: <b>{selected.warehouse.name}</b></span><span>انبار مقابل: <b>{selected.counterWarehouse?.name ?? "—"}</b></span><span>نوع مرجع: <b>{selected.refType ?? "—"}</b></span><span>شناسه مرجع: <b className="break-all">{selected.refId ?? "—"}</b></span></div><div className="overflow-x-auto rounded-xl border dark:border-zinc-700"><table className="w-full text-sm"><thead className="bg-zinc-50 dark:bg-zinc-800"><tr><th className="p-3 text-right">کالا</th><th>Lot</th><th>سریال</th><th>انقضا</th><th>تعداد</th></tr></thead><tbody>{selected.lines.map((line, index) => <tr key={`${line.productId}-${index}`} className="border-t dark:border-zinc-700"><td className="p-3">{line.code} — {line.name}</td><td>{line.lotNumber ?? "—"}</td><td>{line.serialNumber ?? "—"}</td><td>{faDate(line.expiryDate)}</td><td className="font-bold">{line.quantity.toLocaleString("fa-IR")}</td></tr>)}</tbody></table></div><button className={`${secondary} w-full`} onClick={() => void print(selected.id)}><Printer size={17}/>چاپ سند</button></div>}</Modal>
    <ToastViewport toasts={toasts}/>
  </>;
}
