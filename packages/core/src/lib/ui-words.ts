export type UiLang = "en" | "ar";
/** Arabic for the owner dashboards of ScanWise and Tablewise. Keys are the English text; anything missing stays English. */
export const UI_AR: Record<string, string> = {
  // ScanWise
  "My codes": "رموزي", "Analytics": "التحليلات", "Bulk create": "إنشاء بالجملة", "Team": "الفريق", "Domains": "النطاقات", "Plan & billing": "الباقة والفوترة", "Settings": "الإعدادات",
  "Codes": "الرموز", "Scans": "المسح", "New QR code": "رمز QR جديد", "Bulk": "بالجملة", "Workspace": "مساحة العمل", "Go": "انتقال", "Sign out": "تسجيل الخروج",
  "editable codes": "رموز قابلة للتعديل", "of": "من", "Get more codes": "احصل على رموز أكثر", "See plans": "عرض الباقات", "plan": "باقة", "Admin: customers and plans": "الإدارة: العملاء والباقات",
  "Your account details.": "تفاصيل حسابك.", "Language": "اللغة", "The language of your dashboard. It also applies in Tablewise.": "لغة لوحة التحكم. تنطبق أيضاً على Tablewise.",
  "Brand kit": "هوية العلامة", "Tracking": "التتبع", "Delete account": "حذف الحساب", "Signed in with": "تسجيل الدخول عبر", "Member since": "عضو منذ", "Plan": "الباقة",
  "New codes start in this style. Save one from any code with “Use this style for all new codes”.": "تبدأ الرموز الجديدة بهذا النمط. احفظه من أي رمز عبر «استخدم هذا النمط لكل الرموز الجديدة».",
  "Send scans to your own Google Analytics and Meta, and tag links so you can see which codes bring visits.": "أرسل عمليات المسح إلى Google Analytics وMeta الخاصة بك، ووسّم الروابط لمعرفة الرموز التي تجلب الزيارات.",
  "Choose what it opens, fill in the details, then make it look like your brand.": "اختر ما يفتحه الرمز، واملأ التفاصيل، ثم اجعله بهوية علامتك.",
  // Tablewise
  "Restaurants": "المطاعم", "Group": "المجموعة", "Plans": "الباقات", "Today": "اليوم", "Menu": "القائمة", "POS": "نقطة البيع", "Bookings": "الحجوزات", "Insights": "الرؤى",
  "Overview": "نظرة عامة", "Tables & QR": "الطاولات ورموز QR", "Online & bookings": "الطلب أونلاين والحجوزات", "Offers": "العروض", "Feedback": "التقييمات", "Staff": "الموظفون", "Stock": "المخزون",
  "Expenses": "المصروفات", "Reports": "التقارير", "Day close": "إغلاق اليوم", "Messages": "الرسائل", "restaurants": "مطاعم", "restaurant": "مطعم", "tables each": "طاولة لكل مطعم",
  "Open menu": "افتح القائمة", "Close menu": "أغلق القائمة",
};
export const uiT = (lang: UiLang, en: string) => (lang === "ar" ? UI_AR[en] ?? en : en);
