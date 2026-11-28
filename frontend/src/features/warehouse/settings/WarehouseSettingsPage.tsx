"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import { Building2, Edit3, Loader2, Plus, Power, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import { usersApi, type UserData } from "@/lib/api/users";
import { warehouseApi, type Warehouse } from "@/lib/api/warehouse";
import { errorMessage } from "../constants";
import {
  Empty,
  Header,
  inputClass,
  Loading,
  primary,
  secondary,
} from "../components/WarehouseShell";

type Form = {
  number: string;
  name: string;
  address: string;
  parentId: string;
  keeperId: string;
  isActive: boolean;
};
const emptyForm: Form = {
  number: "",
  name: "",
  address: "",
  parentId: "",
  keeperId: "",
  isActive: true,
};

export default function WarehouseSettingsPage() {
  const canCreate = usePermission("create", "warehouses");
  const canUpdate = usePermission("update", "warehouses");
  const canDelete = usePermission("delete", "warehouses");
  const canReadUsers = usePermission("read", "users");
  const { toasts, show } = useToast();
  const [rows, setRows] = useState<Warehouse[]>([]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Warehouse | null | undefined>(
    undefined,
  );
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows((await warehouseApi.warehouses.list(true)).data);
    } catch (e) {
      show("error", errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [show]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (canReadUsers)
      usersApi
        .findAll()
        .then((r) => setUsers(r.data))
        .catch(() => undefined);
  }, [canReadUsers]);
  const root = rows.find((w) => !w.parentId);
  const remove = async (w: Warehouse) => {
    if (
      !confirm(
        `حذف «${w.name}»؟ اگر سابقه عملیاتی داشته باشد فقط غیرفعال می‌شود.`,
      )
    )
      return;
    try {
      await warehouseApi.warehouses.remove(w.id);
      show("success", "ساختار انبار به‌روزرسانی شد");
      void load();
    } catch (e) {
      show("error", errorMessage(e));
    }
  };
  return (
    <>
      <Header
        title="ساختار انبار"
        description="یک انبار عمومی در ریشه و زیرانبارهای عملیاتی؛ انباردار فقط برای زیرانبار تعیین می‌شود."
        action={
          canCreate ? (
            <button className={primary} onClick={() => setEditing(null)}>
              <Plus size={17} />
              انبار جدید
            </button>
          ) : undefined
        }
      />
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty text="هنوز انباری تعریف نشده است." />
      ) : (
        <div className="space-y-3">
          {rows
            .filter((w) => !w.parentId)
            .map((parent) => (
              <div
                key={parent.id}
                className="rounded-2xl border bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <WarehouseRow
                  warehouse={parent}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  onEdit={() => setEditing(parent)}
                  onDelete={() => void remove(parent)}
                />
                <div className="mr-5 mt-4 grid gap-3 border-r-2 border-teal-100 pr-5 md:grid-cols-2">
                  {rows
                    .filter((w) => w.parentId === parent.id)
                    .map((child) => (
                      <WarehouseRow
                        key={child.id}
                        warehouse={child}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        onEdit={() => setEditing(child)}
                        onDelete={() => void remove(child)}
                      />
                    ))}
                </div>
              </div>
            ))}
        </div>
      )}
      <WarehouseForm
        open={editing !== undefined}
        current={editing ?? null}
        root={root}
        users={users}
        canReadUsers={canReadUsers}
        onClose={() => setEditing(undefined)}
        onSaved={() => {
          setEditing(undefined);
          show("success", "انبار ذخیره شد");
          void load();
        }}
      />
      <ToastViewport toasts={toasts} />
    </>
  );
}

function WarehouseRow({
  warehouse,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: {
  warehouse: Warehouse;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`flex flex-col justify-between gap-3 rounded-xl p-3 sm:flex-row sm:items-center ${warehouse.isActive ? "bg-zinc-50 dark:bg-zinc-800" : "bg-rose-50 opacity-70"}`}
    >
      <div className="flex items-center gap-3">
        <span className="rounded-xl bg-teal-100 p-2 text-teal-700">
          <Building2 size={20} />
        </span>
        <div>
          <b>
            {warehouse.number} — {warehouse.name}
          </b>
          <div className="text-xs text-zinc-500">
            {warehouse.parentId
              ? `انباردار: ${warehouse.keeper?.name ?? "تعیین نشده"}`
              : "انبار عمومی (بدون عملیات مستقیم موجودی)"}
            {warehouse.isLocked ? " • قفل انبارگردانی" : ""}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        {!warehouse.isActive && (
          <span className="rounded-lg bg-rose-100 px-2 py-1 text-xs text-rose-700">
            <Power className="inline" size={13} /> غیرفعال
          </span>
        )}
        {canUpdate && (
          <button className={secondary} onClick={onEdit}>
            <Edit3 size={15} />
            ویرایش
          </button>
        )}
        {canDelete && (
          <button
            className="rounded-xl border border-rose-200 p-2 text-rose-600"
            onClick={onDelete}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

function WarehouseForm({
  open,
  current,
  root,
  users,
  canReadUsers,
  onClose,
  onSaved,
}: {
  open: boolean;
  current: Warehouse | null;
  root?: Warehouse;
  users: UserData[];
  canReadUsers: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<Form>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setForm(
      current
        ? {
            number: current.number,
            name: current.name,
            address: current.address ?? "",
            parentId: current.parentId ?? "",
            keeperId: current.keeperId ?? "",
            isActive: current.isActive,
          }
        : { ...emptyForm, parentId: root?.id ?? "" },
    );
    setError("");
  }, [current, open, root]);
  const isRoot = current ? !current.parentId : !root || !form.parentId;
  const save = async () => {
    if (!form.number.trim() || !form.name.trim())
      return setError("شماره و نام انبار الزامی است.");
    setBusy(true);
    setError("");
    try {
      const payload = {
        number: form.number.trim(),
        name: form.name.trim(),
        address: form.address.trim() || undefined,
        parentId: isRoot ? undefined : form.parentId,
        keeperId: isRoot ? undefined : form.keeperId || undefined,
        ...(current ? { isActive: form.isActive } : {}),
      };
      if (current) await warehouseApi.warehouses.update(current.id, payload);
      else await warehouseApi.warehouses.create(payload);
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
      title={current ? "ویرایش انبار" : "تعریف انبار"}
      subtitle={
        isRoot
          ? "انبار عمومی نمی‌تواند انباردار داشته باشد."
          : "عملیات موجودی فقط در زیرانبار انجام می‌شود."
      }
      maxWidth="max-w-2xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          className={inputClass}
          value={form.number}
          onChange={(e) => setForm((v) => ({ ...v, number: e.target.value }))}
          placeholder="شماره انبار"
        />
        <input
          className={inputClass}
          value={form.name}
          onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))}
          placeholder="نام انبار"
        />
        <select
          className={inputClass}
          disabled={!!current && !current.parentId}
          value={form.parentId}
          onChange={(e) =>
            setForm((v) => ({ ...v, parentId: e.target.value, keeperId: "" }))
          }
        >
          <option value="">انبار عمومی (ریشه)</option>
          {root && (!current || current.id !== root.id) && (
            <option value={root.id}>زیرانبارِ {root.name}</option>
          )}
        </select>
        <select
          className={inputClass}
          disabled={isRoot || !canReadUsers}
          value={form.keeperId}
          onChange={(e) => setForm((v) => ({ ...v, keeperId: e.target.value }))}
        >
          <option value="">بدون انباردار</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} — {u.employeeCode ?? u.phoneNumber}
            </option>
          ))}
        </select>
      </div>
      <textarea
        className={`${inputClass} mt-3 h-20 py-3`}
        value={form.address}
        onChange={(e) => setForm((v) => ({ ...v, address: e.target.value }))}
        placeholder="نشانی"
      />
      {current && (
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) =>
              setForm((v) => ({ ...v, isActive: e.target.checked }))
            }
          />{" "}
          فعال باشد
        </label>
      )}
      {!canReadUsers && !isRoot && (
        <p className="mt-3 text-xs text-amber-700">
          برای انتخاب انباردار، دسترسی خواندن کاربران لازم است.
        </p>
      )}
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
        {busy && <Loader2 className="animate-spin" size={17} />}ذخیره انبار
      </button>
    </Modal>
  );
}
