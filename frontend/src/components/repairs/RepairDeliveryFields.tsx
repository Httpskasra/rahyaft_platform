"use client";
import { useState } from "react";
import { repairsApi, type RepairCase, type RepairCaseDetail, type RepairAccessory } from "@/lib/api/repairs";
import type { ToastType } from "@/hooks/useToast";
import { printRepair, type PrintKind } from "./printRepair";

export function RepairAccessoryList({repair, onRefresh, showToast}: {repair: RepairCase; onRefresh?:()=>void; showToast?:(t:ToastType,m:string)=>void}) {
  const [editing,setEditing]=useState(false);
  const [saving,setSaving]=useState(false);
  const [serial,setSerial]=useState(repair.serialNumber??"");
  const [company,setCompany]=useState(repair.companySerialNumber??"");
  const [items,setItems]=useState<RepairAccessory[]>(repair.accessories??[]);
  const canEdit=!!onRefresh && !!showToast && !["DELIVERED","CLOSED","CANCELED","REJECTED","NO_REPAIR_REQUIRED"].includes(repair.status);
  const save=async()=>{
    if(items.some(a=>!a.name.trim()||!Number.isInteger(a.quantity)||a.quantity<1||a.quantity>9999)){showToast?.("error","نام و تعداد صحیح اقلام را وارد کنید");return;}
    setSaving(true);
    try{await repairsApi.updateIntake(repair.id,{serialNumber:serial,companySerialNumber:company,accessories:items.map(a=>({...a,name:a.name.trim()}))});setEditing(false);showToast?.("success","اطلاعات پذیرش به‌روز شد");onRefresh?.();}
    catch(e:unknown){const msg=(e as {response?:{data?:{message?:string|string[]}}})?.response?.data?.message;showToast?.("error",Array.isArray(msg)?msg[0]:msg||"خطا در ذخیره اطلاعات");}
    finally{setSaving(false);}
  };
  if(editing && canEdit) return <section className="space-y-3 rounded-xl border p-3">
    <label className="block text-sm">سریال روی دستگاه<input dir="ltr" maxLength={150} className="block w-full rounded-lg border bg-transparent p-2" value={serial} onChange={e=>setSerial(e.target.value)}/></label>
    <label className="block text-sm">سریال شرکت<input dir="ltr" maxLength={150} className="block w-full rounded-lg border bg-transparent p-2" value={company} onChange={e=>setCompany(e.target.value)}/></label>
    {items.map((a,i)=><div key={i} className="flex gap-2"><input aria-label="نام قلم" maxLength={150} className="min-w-0 flex-1 rounded-lg border bg-transparent p-2" value={a.name} onChange={e=>setItems(xs=>xs.map((x,j)=>i===j?{...x,name:e.target.value}:x))}/><input aria-label="تعداد" type="number" min={1} max={9999} className="w-20 rounded-lg border bg-transparent p-2" value={Number.isNaN(a.quantity)?"":a.quantity} onChange={e=>setItems(xs=>xs.map((x,j)=>i===j?{...x,quantity:e.target.valueAsNumber}:x))}/><button type="button" onClick={()=>setItems(xs=>xs.filter((_,j)=>i!==j))}>حذف</button></div>)}
    <div className="flex flex-wrap gap-3 text-sm"><button type="button" disabled={items.length>=50||saving} onClick={()=>setItems(xs=>[...xs,{name:"",quantity:1}])}>+ افزودن قلم</button><button type="button" disabled={saving} onClick={()=>void save()} className="rounded-lg bg-brand-500 px-3 py-1 text-white">ذخیره</button><button type="button" disabled={saving} onClick={()=>setEditing(false)}>انصراف</button></div>
  </section>;
  return <section className="space-y-2 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
    <p className="text-sm">شماره سریال شرکت: <b dir="ltr">{repair.companySerialNumber || "—"}</b></p>
    <div className="flex justify-between"><h3 className="text-sm font-semibold">اقلام همراه دستگاه</h3>{canEdit && <button type="button" className="text-xs text-brand-600" onClick={()=>{setSerial(repair.serialNumber??"");setCompany(repair.companySerialNumber??"");setItems(repair.accessories??[]);setEditing(true);}}>ویرایش اقلام و سریال‌ها</button>}</div>
    {repair.accessories?.length ? <table className="w-full text-sm"><thead><tr className="border-b text-gray-500"><th className="text-right p-2">نام قلم</th><th className="text-right p-2">تعداد</th></tr></thead><tbody>{repair.accessories.map((a,i) => <tr key={i} className="border-b border-gray-100 dark:border-gray-800"><td className="p-2">{a.name}</td><td className="p-2">{a.quantity.toLocaleString("fa-IR")}</td></tr>)}</tbody></table> : <p className="text-xs text-gray-500">اقلام همراه ثبت نشده است</p>}
  </section>;
}
export function RepairDeliveryFields({repairId,code,onCodeChange,showToast,disabled,showCode}: {repairId:string;code:string;onCodeChange:(s:string)=>void;showToast:(t:ToastType,m:string)=>void;disabled:boolean;showCode:boolean}) {
  const [sending,setSending] = useState(false);
  const resend = async () => {
    setSending(true);
    try { await repairsApi.resendPod(repairId); onCodeChange(""); showToast("success", "کد جدید در لاگ پیامک ثبت شد (حالت آزمایشی)"); }
    catch(e:unknown) { const msg=(e as {response?:{data?:{message?:string|string[]}}})?.response?.data?.message; showToast("error",Array.isArray(msg)?msg[0]:msg||"خطا در ارسال مجدد کد"); }
    finally {setSending(false);}
  };
  return <section className="space-y-2 rounded-xl border border-brand-300 p-3 dark:border-brand-800">
    <h3 className="text-sm font-semibold">تأیید دریافت دستگاه (POD)</h3>
    <p className="text-xs text-gray-500">کد تحویل به شماره مشتری ارسال می‌شود (فعلاً فقط لاگ آزمایشی). پس از دریافت دستگاه، کد را از مشتری بگیرید.</p>
    {showCode && <label className="block text-sm">کد شش رقمی مشتری<input dir="ltr" autoComplete="off" inputMode="numeric" maxLength={6} value={code} disabled={disabled || sending} onChange={e=>onCodeChange(e.target.value.replace(/[^0-9۰-۹٠-٩]/g,""))} className="mt-1 block w-full rounded-lg border bg-transparent p-2 text-center tracking-widest" /></label>}
    <button type="button" disabled={disabled || sending} onClick={()=>void resend()} className="rounded-lg border px-3 py-2 text-sm text-brand-600 disabled:opacity-50">{sending ? "در حال ثبت..." : "ارسال مجدد کد تحویل"}</button>
  </section>;
}
export function RepairPrintButtons({detail}: {detail:RepairCaseDetail|null}) {
  const kinds: [PrintKind,string][] = [["repair","چاپ فرم تعمیر"],["summary","چاپ خلاصه تعمیر"],["history","چاپ تاریخچه تعمیر"]];
  return <div className="flex flex-wrap gap-2">{kinds.map(([kind,label])=><button key={kind} type="button" disabled={!detail} onClick={()=>detail && printRepair(detail,kind)} className="rounded-lg border border-gray-300 px-3 py-2 text-xs dark:border-gray-700 disabled:opacity-50">{label}</button>)}</div>;
}
