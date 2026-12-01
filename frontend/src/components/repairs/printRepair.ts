import { getRepairCustomerName, getRepairCustomerPhone, type RepairCaseDetail } from "@/lib/api/repairs";
import { STATUS_FA, TYPE_FA, formatDate } from "@/features/repairs/components/repairConfig";
export type PrintKind = "repair" | "summary" | "history";
const names = {repair:"فرم پذیرش و تعمیر دستگاه",summary:"فرم خلاصه تعمیر",history:"فرم تاریخچه تعمیر"};
const codes = {repair:"RPR-01",summary:"RPR-02",history:"RPR-03"};
const esc = (v:unknown) => String(v ?? "—").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const row=(label:string,value:unknown)=>`<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`;
const table=(headers:string[],rows:unknown[][])=>`<table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${headers.length}">موردی ثبت نشده است</td></tr>`}</tbody></table>`;
const dateTime=(d:string)=>new Intl.DateTimeFormat("fa-IR",{dateStyle:"short",timeStyle:"short"}).format(new Date(d));
const section=(title:string,html:string)=>`<h2>${esc(title)}</h2>${html}`;
export function buildRepairPrint(r:RepairCaseDetail,kind:PrintKind) {
  const common=`<table>${row("نام مشتری",getRepairCustomerName(r.customer))}${row("شماره تماس",getRepairCustomerPhone(r.customer))}${row("عنوان دستگاه",r.deviceTitle)}${row("سریال روی دستگاه",r.serialNumber)}${row("سریال شرکت",r.companySerialNumber)}${row("نوع تعمیر",TYPE_FA[r.type])}${row("وضعیت",STATUS_FA[r.status])}${row("تکنسین",r.technician?.name)}${row("تاریخ پذیرش",formatDate(r.createdAt))}</table>`;
  const accessories=section("اقلام همراه",table(["ردیف","نام قلم","تعداد"],(r.accessories??[]).map((a,i)=>[i+1,a.name,a.quantity])));
  const problem=section("شرح مشکل اعلام‌شده",`<div class="note">${esc(r.problemDescription)}</div>`);
  const parts=section("قطعات مصرفی",table(["عنوان","تعداد","قیمت واحد","توضیحات"],(r.parts??[]).map(p=>[p.title,p.quantity,p.unitPrice,p.description])));
  const visits=section("مراجعات تعمیر",table(["زمان برنامه‌ریزی","زمان مراجعه","نتیجه","توضیحات"],(r.visits??[]).map(v=>[formatDate(v.scheduledAt),v.visitedAt?formatDate(v.visitedAt):"—",v.result,v.notes])));
  const logs=[...(r.statusLogs??[])].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
  const history=section("تاریخچه تغییر وضعیت",table(["تاریخ","از وضعیت","به وضعیت","کاربر","شرح"],logs.map(l=>[dateTime(l.createdAt),l.oldStatus?STATUS_FA[l.oldStatus]:"—",STATUS_FA[l.newStatus],l.changedBy?.name,l.reason])));
  const lastNotes=logs.filter(l=>l.reason && ["IN_REPAIR","QC","READY_FOR_DELIVERY","DELIVERED"].includes(l.newStatus)).map(l=>`${STATUS_FA[l.newStatus]}: ${l.reason}`).join("\n");
  const summary=section("خلاصه اقدامات و نتیجه",`<table>${row("شروع تعمیر",r.startedAt?formatDate(r.startedAt):"—")}${row("اتمام",r.completedAt?formatDate(r.completedAt):"—")}${row("هزینه تخمینی",r.estimatedCost)}${row("توضیحات تعمیر",r.description)}${row("یادداشت مراحل تعمیر",lastNotes||"—")}</table>`);
  const body=kind==="repair"?problem+accessories:kind==="summary"?problem+summary+accessories+parts:history+visits+parts+accessories;
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${names[kind]} - ${esc(r.caseNumber)}</title><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;background:#fff;color:#111;font:12px/1.8 Tahoma,Arial,sans-serif}header{border:2px solid #111;display:grid;grid-template-columns:1fr 2fr 1fr;align-items:stretch;text-align:center;margin-bottom:12px;break-inside:avoid}header>div{padding:10px;border-left:1px solid #333}header>div:last-child{border:0}h1{font-size:17px;margin:0}h2{font-size:13px;background:#e6e9ed;border:1px solid #444;padding:4px 8px;margin:14px 0 0;break-after:avoid}table{border-collapse:collapse;width:100%;table-layout:fixed;margin:0 0 8px}th,td{border:1px solid #555;text-align:right;padding:5px 8px;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#f2f3f5;font-weight:bold}thead{display:table-header-group}tr{break-inside:avoid}td{vertical-align:top}.note{border:1px solid #555;padding:8px;min-height:45px;white-space:pre-wrap;overflow-wrap:anywhere}.sign{display:grid;grid-template-columns:1fr 1fr;break-inside:avoid;margin-top:20px}.sign div{border:1px solid #333;padding:8px;height:110px}.sign div+div{border-right:0}footer{margin-top:10px;font-size:10px;color:#555}@media print{*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><header><div>خدمات پس از فروش<br>واحد تعمیرات</div><div><h1>${names[kind]}</h1>شماره پرونده: ${esc(r.caseNumber)}</div><div>کد فرم: ${codes[kind]}<br>ویرایش: ۱<br>چاپ: ${esc(formatDate(new Date().toISOString()))}</div></header>${section("مشخصات پرونده",common)}${body}<div class="sign"><div>نام و امضای مشتری<br>تاریخ:</div><div>نام و امضای مسئول تعمیرات<br>تاریخ:</div></div><footer>شماره پرونده: ${esc(r.caseNumber)}</footer></body></html>`;
}
export function printRepair(r:RepairCaseDetail,kind:PrintKind) {
  const frame=document.createElement("iframe");
  frame.setAttribute("title","چاپ فرم تعمیر");
  frame.style.cssText="position:fixed;bottom:0;left:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none";
  frame.onload=()=>{const win=frame.contentWindow;if(!win){frame.remove();return;}win.addEventListener("afterprint",()=>frame.remove(),{once:true});win.focus();win.print();setTimeout(()=>frame.remove(),300000);};
  frame.srcdoc=buildRepairPrint(r,kind);document.body.appendChild(frame);
}
