"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { translations } from "@/lib/i18n";
import {
  ChevronDown,
  User,
  // CalendarDays,
  // User,
  // ListTodo,
  // FileText,
  // Table2,
  // MessageSquare,
  // Mail,
  // Receipt,
  IdCardLanyard,
  Wrench,
  FileText as FileTextIcon,
  Building2,
  LucideCalendarClock,
  MessageSquare,
  Factory,
  ShoppingCart,
  PackageOpen,
  Bell,
  // PieChart,
} from "lucide-react";
import { usePermission } from "@/hooks/usePermission";

const t = translations;

type GroupKey =
  | "داشبورد"
  | "تقویم"
  | "پروفایل"
  | "نقش ها"
  | "دپارتمان‌ها"
  | "فرم‌ها"
  | "جداول"
  | "صفحات"
  | "چت"
  | "ایمیل"
  | "فاکتور"
  | "نمودارها"
  | "تعمیرات"
  | "کاربران"
  | "مشتریان"
  | "ترددهای روزانه"
  | "استخدام";

function MenuGroupTitle({
  collapsed,
  title,
}: {
  collapsed: boolean;
  title: string;
}) {
  return (
    <h3 className="mb-4 text-xs uppercase leading-[20px] text-indigo-400 dark:text-zinc-500">
      <span className={collapsed ? "lg:hidden" : ""}>{title}</span>
      <span className={collapsed ? "hidden lg:block mx-auto" : "hidden"}>
        •••
      </span>
    </h3>
  );
}

// function MenuItem({
//   collapsed,
//   icon,
//   label,
//   href,
//   active,
//   right,
// }: {
//   collapsed: boolean;
//   icon: React.ReactNode;
//   label: string;
//   href: string;
//   active?: boolean;
//   right?: React.ReactNode;
// }) {
//   return (
//     <Link
//       href={href}
//       className={[
//         "menu-item group",
//         active ? "menu-item-active" : "menu-item-inactive",
//       ].join(" ")}>
//       <span className={active ? "text-brand-500 dark:text-brand-400" : ""}>
//         {icon}
//       </span>

//       <span
//         className={["menu-item-text", collapsed ? "lg:hidden" : ""].join(" ")}>
//         {label}
//       </span>

//       {right}
//     </Link>
//   );
// }

function DropdownItem({
  href,
  label,
  active,
  badge,
}: {
  href: string;
  label: string;
  active?: boolean;
  badge?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={[
        "menu-dropdown-item group",
        active ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive",
      ].join(" ")}>
      {label}
      {badge ?
        <span className="absolute left-3 flex items-center gap-1">{badge}</span>
      : null}
    </Link>
  );
}

export function SidebarNav({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  const canReadRoles = usePermission("read", "roles");
  const canReadUsers = usePermission("read", "users");
  const canReadDepartments = usePermission("read", "departments");
  const canReadOrganizationChart = canReadDepartments;
  const canReadRecruitment = usePermission("read", "recruitment-applications");
  const canManageRecruitment = usePermission("manage", "recruitment-settings");
  const canReadCommunication = usePermission("read", "communication");
  const canReadProductionRuns = usePermission("read", "production-runs");
  const canReadProductionFlows = usePermission("read", "production-flows");
  const canReadCustomers = usePermission("read", "customers");
  const canReadRepairFeedback = usePermission("read", "repairs");
  const canReadWarehouses = usePermission("read", "warehouses");
  const canReadWarehouseReceipts = usePermission("read", "warehouse-receipts");
  const canCreateWarehouseReceipts = usePermission("create", "warehouse-receipts");
  const canReadWarehouseTransfers = usePermission("read", "warehouse-transfers");
  const canCreateWarehouseTransfers = usePermission("create", "warehouse-transfers");
  const canApproveWarehouseTransfers = usePermission("approve", "warehouse-transfers");
  const canReceiveWarehouseTransfers = usePermission("receive", "warehouse-transfers");
  const canCreateWarehouseOutbound = usePermission("create", "warehouse-outbound");
  const canAllocateWarehouseOutbound = usePermission("allocate", "warehouse-outbound");
  const canProcessWarehouseOutbound = usePermission("process", "warehouse-outbound");
  const canReadStocktakes = usePermission("read", "stocktakes");
  const canManageStocktakes = usePermission("manage", "stocktakes");
  const canCountStocktakes = usePermission("count", "stocktakes");
  const canUseWarehouse = canReadWarehouses || canReadWarehouseReceipts || canCreateWarehouseReceipts || canReadWarehouseTransfers || canCreateWarehouseTransfers || canApproveWarehouseTransfers || canReceiveWarehouseTransfers || canCreateWarehouseOutbound || canAllocateWarehouseOutbound || canProcessWarehouseOutbound || canReadStocktakes || canManageStocktakes || canCountStocktakes;
  const canReadProduction = canReadProductionRuns || canReadProductionFlows;
  // تعیین کدام dropdown باید باز باشد بر اساس pathname
  const getInitialOpenGroup = (): GroupKey => {
    if (
      pathname.startsWith("/dashboard/repairs") ||
      // pathname.startsWith("/dashboard/customers") ||
      // pathname.startsWith("/dashboard/devices") ||
      // pathname.startsWith("/dashboard/technicians")||
      pathname.startsWith("/dashboard/repairs/my-tasks")
    ) {
      return "تعمیرات";
    }
    if (pathname.startsWith("/dashboard/customers")) {
      return "مشتریان";
    }
    if (pathname.startsWith("/dashboard/forms") || pathname.startsWith("/dashboard/approvals") || pathname.startsWith("/dashboard/signature-requests")) {
      return "فرم‌ها";
    }
    return "داشبورد";
  };

  const [open, setOpen] = React.useState<GroupKey>(getInitialOpenGroup());

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <nav>
      <div>
        <MenuGroupTitle collapsed={collapsed} title={t.common.menu} />

        <ul className="mb-6 flex flex-col gap-4">
          <li>
            <Link href="/dashboard/notifications" className={["menu-item group", isActive("/dashboard/notifications") ? "menu-item-active" : "menu-item-inactive"].join(" ")}>
              <Bell size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>اعلان‌ها</span>
            </Link>
          </li>
          <li>
            <Link
              href="/dashboard/commerce/requests"
              className={[
                "menu-item group",
                isActive("/dashboard/commerce") ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}
            >
              <ShoppingCart size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>بازرگانی</span>
            </Link>
          </li>
          {canUseWarehouse && (
            <li>
              <Link
                href="/dashboard/warehouse"
                className={[
                  "menu-item group",
                  isActive("/dashboard/warehouse") ? "menu-item-active" : "menu-item-inactive",
                ].join(" ")}
              >
                <PackageOpen size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>انبار</span>
              </Link>
            </li>
          )}
          {canReadProduction && (
            <li>
              <Link
                href="/dashboard/production"
                className={[
                  "menu-item group",
                  isActive("/dashboard/production") ? "menu-item-active" : "menu-item-inactive",
                ].join(" ")}
              >
                <Factory size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>تولید</span>
              </Link>
            </li>
          )}
          {canReadCommunication && (
            <li>
              <Link
                href="/dashboard/communications"
                className={[
                  "menu-item group",
                  isActive("/dashboard/communications") ? "menu-item-active" : "menu-item-inactive",
                ].join(" ")}
              >
                <MessageSquare size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>ارتباطات سازمانی</span>
              </Link>
            </li>
          )}
          {(canReadRecruitment || canManageRecruitment) && (
            <li>
              <button
                type="button"
                onClick={() => setOpen((v) => (v === "استخدام" ? ("" as GroupKey) : "استخدام"))}
                className={[
                  "menu-item group w-full text-right",
                  pathname.startsWith("/dashboard/recruitment") ? "menu-item-active" : "menu-item-inactive",
                ].join(" ")}
              >
                <IdCardLanyard size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>استخدام و جذب نیرو</span>
                <span className={["menu-item-arrow", collapsed ? "lg:hidden" : ""].join(" ")}>
                  <ChevronDown size={18} className={open === "استخدام" ? "rotate-180" : ""} />
                </span>
              </button>
              <div className="translate transform overflow-hidden">
                <ul className={["menu-dropdown", open === "استخدام" ? "open" : "closed", collapsed ? "lg:hidden" : ""].join(" ")}>
                  {canReadRecruitment && <li><DropdownItem href="/dashboard/recruitment" label="پرونده‌های استخدام" active={pathname === "/dashboard/recruitment" || /^\/dashboard\/recruitment\/[^/]+$/.test(pathname)} /></li>}
                  {canManageRecruitment && <li><DropdownItem href="/dashboard/recruitment/settings" label="فرم‌ها و فرصت‌های شغلی" active={isActive("/dashboard/recruitment/settings")} /></li>}
                </ul>
              </div>
            </li>
          )}

          {/* Dashboard dropdown */}
          {/* <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "داشبورد" ? ("" as any) : "داشبورد"))
              }
              className={[
                "menu-item group w-full text-right",
                open === "داشبورد" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <LayoutDashboard size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>
                {t.common.dashboard}
              </span>

              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "داشبورد" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {
              <div className="translate transform  overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "داشبورد" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/ecommerce"
                      label={t.dashboard.ecommerce}
                      active={isActive("/ecommerce")}
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/analytics"
                      label={t.dashboard.analytics}
                      active={isActive("/analytics")}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/marketing"
                      label={t.dashboard.marketing}
                      active={isActive("/marketing")}
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/crm"
                      label={t.dashboard.crm}
                      active={isActive("/crm")}
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/stocks"
                      label={t.dashboard.stocks}
                      active={isActive("/stocks")}
                      badge={
                        <>
                          <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                            {t.dashboard.new}
                          </span>
                          <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                            {t.dashboard.pro}
                          </span>
                        </>
                      }
                    />
                  </li>
                </ul>
              </div>
            }
          </li> */}
          {/* fixing dropdown */}
          {canReadCustomers && <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "مشتریان" ? ("" as any) : "مشتریان"))
              }
              className={[
                "menu-item group w-full text-right",
                open === "مشتریان" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <User size={20} />

              <span className={collapsed ? "lg:hidden" : ""}>مشتریان</span>

              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "مشتریان" ? "rotate-180" : ""}
                />
              </span>
            </button>

            <div className="translate transform overflow-hidden">
              <ul
                className={[
                  "menu-dropdown",
                  open === "مشتریان" ? "open" : "closed",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <li>
                  <DropdownItem
                    href="/dashboard/customers"
                    label="مدیریت مشتریان"
                    active={isActive("/dashboard/customers")}
                  />
                </li>
              </ul>
            </div>
          </li>}
          <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "تعمیرات" ? ("" as any) : "تعمیرات"))
              }
              className={[
                "menu-item group w-full text-right",
                open === "تعمیرات" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <Wrench size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>تعمیرات</span>

              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "تعمیرات" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {
              <div className="translate transform  overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "تعمیرات" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/dashboard/repairs"
                      label="اصلی"
                      active={isActive("/dashboard/repairs")}
                    />
                  </li>
                  {canReadRepairFeedback && <li><DropdownItem href="/dashboard/repairs/feedback" label="نظرات و انتقادات" active={isActive("/dashboard/repairs/feedback")} /></li>}
                  {/* <li>
                    <DropdownItem
                      href="/dashboard/repairs/customers"
                      label="مشتری "
                      active={isActive("/dashboard/repairs/customers")}
                    />
                  </li> */}
                  {/* <li>
                    <DropdownItem
                      href="/dashboard/repairs/devices"
                      label="دستگاه "
                      active={isActive("/dashboard/repairs/devices")}
                    />
                  </li> */}
                  {/* <li>
                    <DropdownItem
                      href="/dashboard/repairs/orders"
                      label="سفارش "
                      active={isActive("/dashboard/repairs/orders")}
                    />
                  </li> */}
                  {/* <li>
                    <DropdownItem
                      href="/dashboard/repairs/technicians"
                      label="تکنسین "
                      active={isActive("/dashboard/repairs/technicians")}
                    />
                  </li> */}
                  <li>
                    <DropdownItem
                      href="/dashboard/repairs/my-tasks"
                      label="وظایف من"
                      active={isActive("/dashboard/repairs/my-tasks")}
                    />
                  </li>
                </ul>
              </div>
            }
          </li>
          {/* profile dropdown */}
          <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "پروفایل" ? ("" as any) : "پروفایل"))
              }
              className={[
                "menu-item group w-full text-right",
                open === "پروفایل" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <User size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>پروفایل</span>

              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "پروفایل" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {
              <div className="translate transform  overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "پروفایل" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/dashboard/profile"
                      label="اطلاعات کاربری"
                      active={isActive("/dashboard/profile")}
                    />
                  </li>
                </ul>
              </div>
            }
          </li>
          {canReadUsers && (
            <li>
              <button
                type="button"
                onClick={() =>
                  setOpen((v) => (v === "کاربران" ? ("" as any) : "کاربران"))
                }
                className={[
                  "menu-item group w-full text-right",
                  open === "کاربران" ? "menu-item-active" : (
                    "menu-item-inactive"
                  ),
                ].join(" ")}>
                <User size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>کاربران</span>

                <span
                  className={[
                    "menu-item-arrow",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <ChevronDown
                    size={18}
                    className={open === "کاربران" ? "rotate-180" : ""}
                  />
                </span>
              </button>

              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "کاربران" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/dashboard/users"
                      label="مدیریت کاربران"
                      active={isActive("/dashboard/users")}
                    />
                  </li>
                </ul>
              </div>
            </li>
          )}
          {canReadRoles && (
            <li>
              <button
                type="button"
                onClick={() =>
                  setOpen((v) => (v === "نقش ها" ? ("" as any) : "نقش ها"))
                }
                className={[
                  "menu-item group w-full text-right",
                  open === "نقش ها" ? "menu-item-active" : "menu-item-inactive",
                ].join(" ")}>
                <IdCardLanyard size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>نقش ها</span>

                <span
                  className={[
                    "menu-item-arrow",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <ChevronDown
                    size={18}
                    className={open === "نقش ها" ? "rotate-180" : ""}
                  />
                </span>
              </button>

              {
                <div className="translate transform  overflow-hidden">
                  <ul
                    className={[
                      "menu-dropdown",
                      open === "نقش ها" ? "open" : "closed",
                      collapsed ? "lg:hidden" : "",
                    ].join(" ")}>
                    <li>
                      <DropdownItem
                        href="/dashboard/roles"
                        label="افزودن نقش و دسترسی"
                        active={isActive("/dashboard/roles")}
                      />
                    </li>
                  </ul>
                </div>
              }
            </li>
          )}

          {canReadDepartments && (
            <li>
              <button
                type="button"
                onClick={() =>
                  setOpen((value) =>
                    value === "دپارتمان‌ها" ? ("" as any) : "دپارتمان‌ها",
                  )
                }
                className={[
                  "menu-item group w-full text-right",
                  open === "دپارتمان‌ها" ? "menu-item-active" : (
                    "menu-item-inactive"
                  ),
                ].join(" ")}>
                <Building2 size={20} />

                <span className={collapsed ? "lg:hidden" : ""}>
                  دپارتمان‌ها
                </span>

                <span
                  className={[
                    "menu-item-arrow",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <ChevronDown
                    size={18}
                    className={open === "دپارتمان‌ها" ? "rotate-180" : ""}
                  />
                </span>
              </button>

              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "دپارتمان‌ها" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/dashboard/departments"
                      label="مدیریت دپارتمان‌ها"
                      active={isActive("/dashboard/departments")}
                    />
                  </li>

                  {canReadOrganizationChart && (
                    <li>
                      <DropdownItem
                        href="/dashboard/organization-chart"
                        label="چارت سازمانی"
                        active={isActive("/dashboard/organization-chart")}
                      />
                    </li>
                  )}
                </ul>
              </div>
            </li>
          )}

          {
            <li>
              <button
                type="button"
                onClick={() =>
                  setOpen((v) => (v === "فرم‌ها" ? ("" as any) : "فرم‌ها"))
                }
                className={[
                  "menu-item group w-full text-right",
                  open === "فرم‌ها" ? "menu-item-active" : "menu-item-inactive",
                ].join(" ")}>
                <FileTextIcon size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>فرم‌ها</span>
                <span
                  className={[
                    "menu-item-arrow",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <ChevronDown
                    size={18}
                    className={open === "فرم‌ها" ? "rotate-180" : ""}
                  />
                </span>
              </button>
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "فرم‌ها" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li><DropdownItem href="/dashboard/forms" label="مرکز فرم‌ها" active={pathname === "/dashboard/forms"} /></li>
                  <li><DropdownItem href="/dashboard/forms/fill" label="جستجو و تکمیل فرم" active={isActive("/dashboard/forms/fill")} /></li>
                  <li><DropdownItem href="/dashboard/forms/my-submissions" label="پاسخ‌های من" active={isActive("/dashboard/forms/my-submissions")} /></li>
                  <li><DropdownItem href="/dashboard/approvals" label="کارتابل تأیید" active={isActive("/dashboard/approvals")} /></li>
                  <li><DropdownItem href="/dashboard/signature-requests" label="تأیید تغییر امضا" active={isActive("/dashboard/signature-requests")} /></li>
                  <li><DropdownItem href="/dashboard/forms/manage" label="مدیریت فرم‌ها" active={isActive("/dashboard/forms/manage")} /></li>
                </ul>
              </div>
            </li>
          }
          {
            <li>
              <button
                type="button"
                onClick={() =>
                  setOpen((v) =>
                    v === "ترددهای روزانه" ? ("" as any) : "ترددهای روزانه",
                  )
                }
                className={[
                  "menu-item group w-full text-right",
                  open === "ترددهای روزانه" ? "menu-item-active" : (
                    "menu-item-inactive"
                  ),
                ].join(" ")}>
                <LucideCalendarClock size={20} />
                <span className={collapsed ? "lg:hidden" : ""}>
                  ترددهای روزانه
                </span>
                <span
                  className={[
                    "menu-item-arrow",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <ChevronDown
                    size={18}
                    className={open === "ترددهای روزانه" ? "rotate-180" : ""}
                  />
                </span>
              </button>
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown",
                    open === "ترددهای روزانه" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/dashboard/attendance"
                      label="آپلود ترددهای روزانه"
                      active={isActive("/dashboard/attendance")}
                    />
                    <DropdownItem
                      href="/dashboard/attendance/list"
                      label="گزارش و تحلیل تردد"
                      active={isActive("/dashboard/attendance/list")}
                    />
                  </li>
                </ul>
              </div>
            </li>
          }

          {/* <li>
            <MenuItem
              collapsed={collapsed}
              href="/calendar"
              label={t.common.calendar}
              icon={<CalendarDays size={20} />}
            />
          </li> */}

          {/* <li>
            <MenuItem
              collapsed={collapsed}
              href="/profile"
              label={t.common.userProfile}
              icon={<User size={20} />}
            />
          </li> */}

          {/* Task dropdown */}
          {/* <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "وظیفه" ? ("" as any) : "وظیفه"))
              }
              className={[
                "menu-item group w-full text-left",
                open === "وظیفه" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <ListTodo size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>
                {t.common.task}
              </span>
              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "وظیفه" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown mt-2 flex flex-col gap-1 pr-9",
                    open === "وظیفه" ? "open" : "closed",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/task/list"
                      label={t.task.list}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/task/kanban"
                      label={t.task.kanban}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                </ul>
              </div>
            }
          </li> */}

          {/* Forms dropdown */}
          {/* <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "فرم‌ها" ? ("" as any) : "فرم‌ها"))
              }
              className={[
                "menu-item group w-full text-left",
                open === "فرم‌ها" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <FileText size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>
                {t.common.forms}
              </span>
              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "فرم‌ها" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {open === "فرم‌ها" && (
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown mt-2 flex flex-col gap-1 pr-9",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/forms/elements"
                      label={t.forms.elements}
                    />
                  </li>
                  <li>
                    <DropdownItem href="/forms/layout" label={t.forms.layout} />
                  </li>
                </ul>
              </div>
            )}
          </li> */}

          {/* Tables dropdown */}
          {/* <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "جداول" ? ("" as any) : "جداول"))
              }
              className={[
                "menu-item group w-full text-left",
                open === "جداول" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <Table2 size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>
                {t.common.tables}
              </span>
              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "جداول" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {open === "جداول" && (
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown mt-2 flex flex-col gap-1 pr-9",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem href="/tables/basic" label={t.tables.basic} />
                  </li>
                  <li>
                    <DropdownItem
                      href="/tables/data"
                      label={t.tables.data}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                </ul>
              </div>
            )}
          </li> */}
        </ul>
      </div>

      {/* Support */}
      {/* <div>
        <MenuGroupTitle collapsed={collapsed} title={t.common.support} />
        <ul className="mb-6 flex flex-col gap-4">
          <li>
            <MenuItem
              collapsed={collapsed}
              href="/chat"
              label={t.common.chat}
              icon={<MessageSquare size={20} />}
            />
          </li>
          <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "ایمیل" ? ("" as any) : "ایمیل"))
              }
              className={[
                "menu-item group w-full text-left",
                open === "ایمیل" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <Mail size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>
                {t.common.email}
              </span>
              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "ایمیل" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {open === "ایمیل" && (
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown mt-2 flex flex-col gap-1 pr-9",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/email/inbox"
                      label={t.email.inbox}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/email/details"
                      label={t.email.details}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                </ul>
              </div>
            )}
          </li>
          <li>
            <MenuItem
              collapsed={collapsed}
              href="/invoice"
              label={t.common.invoice}
              icon={<Receipt size={20} />}
            />
          </li>
        </ul>
      </div> */}

      {/* Others */}
      {/* <div>
        <MenuGroupTitle collapsed={collapsed} title={t.common.others} />
        <ul className="mb-6 flex flex-col gap-4">
          <li>
            <button
              type="button"
              onClick={() =>
                setOpen((v) => (v === "نمودارها" ? ("" as any) : "نمودارها"))
              }
              className={[
                "menu-item group w-full text-left",
                open === "نمودارها" ? "menu-item-active" : "menu-item-inactive",
              ].join(" ")}>
              <PieChart size={20} />
              <span className={collapsed ? "lg:hidden" : ""}>
                {t.common.charts}
              </span>
              <span
                className={[
                  "menu-item-arrow",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}>
                <ChevronDown
                  size={18}
                  className={open === "نمودارها" ? "rotate-180" : ""}
                />
              </span>
            </button>

            {open === "نمودارها" && (
              <div className="translate transform overflow-hidden">
                <ul
                  className={[
                    "menu-dropdown mt-2 flex flex-col gap-1 pr-9",
                    collapsed ? "lg:hidden" : "",
                  ].join(" ")}>
                  <li>
                    <DropdownItem
                      href="/charts/line"
                      label={t.charts.line}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/charts/bar"
                      label={t.charts.bar}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                  <li>
                    <DropdownItem
                      href="/charts/pie"
                      label={t.charts.pie}
                      badge={
                        <span className="menu-dropdown-badge menu-dropdown-badge-inactive">
                          {t.dashboard.pro}
                        </span>
                      }
                    />
                  </li>
                </ul>
              </div>
            )}
          </li>
        </ul>
      </div> */}
    </nav>
  );
}
