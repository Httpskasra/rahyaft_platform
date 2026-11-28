"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  ArrowLeftRight,
  Boxes,
  ClipboardCheck,
  FileText,
  PackageCheck,
  PackageOpen,
  Truck,
} from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { cn } from "@/lib/cn";
export const inputClass =
  "h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-zinc-700 dark:bg-zinc-900";
export const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-40";
export const secondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-bold dark:border-zinc-700 dark:bg-zinc-900 disabled:opacity-40";
export function Loading() {
  return (
    <div className="flex justify-center p-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
    </div>
  );
}
export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-sm text-zinc-500 dark:border-zinc-700">
      {text}
    </div>
  );
}
export function Header({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <h2 className="text-xl font-black">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-zinc-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
export function WarehouseShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const canWarehouses = usePermission("read", "warehouses");
  const canCreateWarehouse = usePermission("create", "warehouses");
  const canUpdateWarehouse = usePermission("update", "warehouses");
  const canDeleteWarehouse = usePermission("delete", "warehouses");
  const canReadReceipts = usePermission("read", "warehouse-receipts");
  const canCreateReceipts = usePermission("create", "warehouse-receipts");
  const canReadTransfers = usePermission("read", "warehouse-transfers");
  const canCreateTransfers = usePermission("create", "warehouse-transfers");
  const canApproveTransfers = usePermission("approve", "warehouse-transfers");
  const canReceiveTransfers = usePermission("receive", "warehouse-transfers");
  const canAllocateOutbound = usePermission("allocate", "warehouse-outbound");
  const canProcessOutbound = usePermission("process", "warehouse-outbound");
  const canCreateOutbound = usePermission("create", "warehouse-outbound");
  const canReadStocktakes = usePermission("read", "stocktakes");
  const canManageStocktakes = usePermission("manage", "stocktakes");
  const canCountStocktakes = usePermission("count", "stocktakes");
  const canReceipts = canReadReceipts || canCreateReceipts;
  const canTransfers =
    canReadTransfers ||
    canCreateTransfers ||
    canApproveTransfers ||
    canReceiveTransfers;
  const canOutbound =
    canAllocateOutbound || canProcessOutbound || canCreateOutbound;
  const canStocktakes =
    canReadStocktakes || canManageStocktakes || canCountStocktakes;
  const canSettings =
    canWarehouses ||
    canCreateWarehouse ||
    canUpdateWarehouse ||
    canDeleteWarehouse;
  const tabs = [
    {
      h: "/dashboard/warehouse/stock",
      l: "موجودی",
      i: Boxes,
      s: canWarehouses,
    },
    {
      h: "/dashboard/warehouse/receipts",
      l: "ورود کالا",
      i: PackageCheck,
      s: canReceipts,
    },
    {
      h: "/dashboard/warehouse/transfers",
      l: "انتقال",
      i: ArrowLeftRight,
      s: canTransfers,
    },
    {
      h: "/dashboard/warehouse/outbound",
      l: "خروج کالا",
      i: Truck,
      s: canOutbound,
    },
    {
      h: "/dashboard/warehouse/invoices",
      l: "اسناد",
      i: FileText,
      s: canWarehouses,
    },
    {
      h: "/dashboard/warehouse/stocktakes",
      l: "انبارگردانی",
      i: ClipboardCheck,
      s: canStocktakes,
    },
    {
      h: "/dashboard/warehouse/settings",
      l: "ساختار انبار",
      i: Archive,
      s: canSettings,
    },
  ];
  return (
    <div dir="rtl" className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-6">
      <div className="rounded-3xl bg-gradient-to-l from-teal-700 via-teal-600 to-cyan-600 p-6 text-white shadow-lg shadow-teal-500/10">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-white/15 p-3">
            <PackageOpen size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-black">مدیریت انبار</h1>
            <p className="mt-1 text-sm text-teal-100">
              موجودی، ورود، انتقال، خروج و انبارگردانی یکپارچه
            </p>
          </div>
        </div>
      </div>
      <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
        {tabs
          .filter((x) => x.s)
          .map((x) => {
            const I = x.i;
            const active = path === x.h || path.startsWith(x.h + "/");
            return (
              <Link
                key={x.h}
                href={x.h}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold",
                  active
                    ? "bg-teal-600 text-white"
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800",
                )}
              >
                <I size={17} />
                {x.l}
              </Link>
            );
          })}
      </nav>
      {children}
    </div>
  );
}
