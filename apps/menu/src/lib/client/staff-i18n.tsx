"use client";
import { createContext, useCallback, useContext } from "react";

/** Arabic for the POS, kitchen and staff screens. Keys are the English text; anything missing shows in English. */
const AR: Record<string, string> = {
  "POS": "نقطة البيع", "Offline": "غير متصل", "waiting to send": "بانتظار الإرسال", "Open drawer": "فتح الدرج", "Kitchen": "المطبخ", "Close day": "إغلاق اليوم", "Back": "رجوع", "OK": "حسناً",
  "All": "الكل", "+ Delivery app": "+ تطبيق توصيل", "+ Takeaway": "+ سفري", "Free": "متاحة", "seats": "مقاعد", "Takeaway and delivery": "السفري والتوصيل", "Takeaway": "سفري", "takeaway": "سفري",
  "Online delivery": "توصيل أونلاين", "Online pickup": "استلام أونلاين", "Order for": "طلب لـ", "Payment": "دفعة",
  "Back online. Everything saved offline has been sent.": "عاد الاتصال. تم إرسال كل ما حُفظ دون اتصال.",
  "No connection. Saved on this device: it will be sent when the connection is back.": "لا يوجد اتصال. تم الحفظ على هذا الجهاز وسيُرسل عند عودة الاتصال.",
  "Asking for the bill": "يطلب الفاتورة", "Calling a waiter": "ينادي النادل", "Done": "تم", "Delivery app order": "طلب من تطبيق توصيل", "No orders yet. Tap + Add.": "لا توجد طلبات بعد. اضغط + إضافة.",
  "Order": "طلب", "new": "جديد", "preparing": "قيد التحضير", "ready": "جاهز", "served": "قُدّم", "cancelled": "ملغى", "Removed": "أُزيل",
  "Subtotal": "المجموع الفرعي", "Discount": "خصم", "Service": "الخدمة", "(waived)": "(معفاة)", "Tax": "الضريبة", "Total": "الإجمالي", "Due": "المستحق", "waiting": "بالانتظار", "tip": "إكرامية",
  "cash": "نقداً", "card": "بطاقة", "other": "أخرى", "online": "أونلاين",
  "+ Add items": "+ إضافة أصناف", "+ Add": "+ إضافة", "Bill": "الفاتورة", "Move": "نقل", "Loyalty · promo": "الولاء · كود خصم", "Print bill": "طباعة الفاتورة", "Card QR": "رمز الدفع بالبطاقة", "Pay": "ادفع", "Clear table": "إخلاء الطاولة", "Close bill": "إغلاق الفاتورة",
  "Close with the rest unpaid? It will show in the reports as unpaid.": "إغلاق مع بقاء مبلغ غير مدفوع؟ سيظهر في التقارير كغير مدفوع.", "Close without full payment (manager)": "إغلاق دون دفع كامل (المدير)",
  "Closed": "مغلقة", "Invoice": "فاتورة", "Print receipt": "طباعة الإيصال", "Send on WhatsApp": "إرسال عبر واتساب", "your bill": "فاتورتك", "thanks for visiting! Your receipt": "شكراً لزيارتك! إيصالك",
  "Search dishes": "ابحث عن طبق", "Sold out": "نفدت الكمية", "Sending…": "جارٍ الإرسال…", "Send to kitchen": "أرسل إلى المطبخ",
  "← Back to bill": "→ العودة إلى الفاتورة", "Card terminal": "جهاز البطاقة", "Split equally": "تقسيم بالتساوي", "No split": "بدون تقسيم", "ways": "أقسام", "Amount for this payment": "مبلغ هذه الدفعة", "Tip (optional)": "إكرامية (اختياري)",
  "Cash given": "النقد المستلم", "Short by": "ناقص", "Change": "الباقي", "Recording…": "جارٍ التسجيل…", "Take": "استلم", "by card": "بالبطاقة",
  "App order number": "رقم الطلب في التطبيق", "Customer name (optional)": "اسم العميل (اختياري)", "Cancel": "إلغاء", "Open and add items": "افتح وأضف الأصناف",
  "Disconnect the printer on this device?": "فصل الطابعة عن هذا الجهاز؟", "Printer connected": "الطابعة متصلة", "Printer": "الطابعة", "Connect printer": "توصيل الطابعة",
  // kitchen
  "New": "جديد", "Cooking": "قيد الطهي", "Ready to serve": "جاهز للتقديم", "Start": "ابدأ", "Ready": "جاهز", "Served": "قُدّم", "Sound on": "الصوت مفعّل", "Sound off": "الصوت مغلق",
  "Offline — retrying": "غير متصل — إعادة المحاولة", "From the table QR": "من رمز الطاولة", "From the POS": "من نقطة البيع", "Online order": "طلب أونلاين", "Nothing here.": "لا شيء هنا.", "Just served:": "قُدّم للتو:",
  "Tap to bring back": "اضغط للإرجاع", "Auto-print": "طباعة تلقائية", "Print": "طباعة", "Cancel order": "إلغاء الطلب",
  // venue home and login
  "Who's working?": "من يعمل الآن؟", "Enter your PIN": "أدخل رمزك", "Sign in": "دخول", "Sign out": "خروج", "Wrong PIN.": "رمز خاطئ.",
};

const Ctx = createContext<"en" | "ar">("en");
export function StaffLang({ lang, children }: { lang: "en" | "ar"; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}><div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="contents">{children}</div></Ctx.Provider>;
}
export type Tx = (en: string) => string;
export function useT(): Tx {
  const lang = useContext(Ctx);
  return useCallback((en: string) => (lang === "ar" ? AR[en] ?? en : en), [lang]);
}
export const useStaffLang = () => useContext(Ctx);
