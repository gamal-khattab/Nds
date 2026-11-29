export type LoginLocale = "ar" | "en";

export const loginText = {
  ar: {
    title: "تسجيل الدخول | NDS Technology",
    welcome: "مرحبًا بعودتك",
    intro: "سجّل الدخول للوصول إلى مركز إدارة موقع NDS Technology.",
    security: "اتصال آمن · صلاحيات حسب دور المستخدم",
    visualA: "إدارة موحّدة",
    visualB: "لحضور رقمي متكامل.",
    switchLabel: "English",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    otp: "رمز التحقق أو رمز الاسترداد",
    otpTitle: "التحقق بخطوتين",
    otpHint: "افتح تطبيق المصادقة وأدخل الرمز المكوّن من 6 أرقام، أو استخدم رمز استرداد.",
    checking: "جارٍ التحقق...",
    submit: "تسجيل الدخول",
    verify: "تأكيد الرمز",
    success: "تم الدخول · جارٍ التحويل",
    arrow: "←",
    note: "إذا لم يكن لديك حساب إداري، تواصل مع مسؤول المنصة.",
    errLogin: "تعذر تسجيل الدخول. تحقق من البيانات وحاول مرة أخرى.",
    errServer: "تعذر الاتصال بالخادم. حاول مرة أخرى بعد قليل.",
    backToSite: "العودة للموقع",
    show: "إظهار كلمة المرور",
    hide: "إخفاء كلمة المرور",
    caps: "زر Caps Lock مفعّل",
    remember: "تذكّر بريدي على هذا الجهاز",
    back: "رجوع",
    b1: "اتصال مشفّر",
    b2: "تحقق بخطوتين",
    b3: "صلاحيات حسب الدور",
    eyebrow: "مركز الإدارة"
  },
  en: {
    title: "Sign in | NDS Technology",
    welcome: "Welcome back",
    intro: "Sign in to access the NDS Technology website control center.",
    security: "Secure connection · Permissions by user role",
    visualA: "Unified management",
    visualB: "for a complete digital presence.",
    switchLabel: "العربية",
    email: "Email",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    otp: "Verification or recovery code",
    otpTitle: "Two-step verification",
    otpHint: "Open your authenticator app and enter the 6-digit code, or use a recovery code.",
    checking: "Verifying...",
    submit: "Sign in",
    verify: "Confirm code",
    success: "Signed in · redirecting",
    arrow: "→",
    note: "If you do not have an admin account, contact the platform administrator.",
    errLogin: "Could not sign in. Check your details and try again.",
    errServer: "Could not reach the server. Please try again shortly.",
    backToSite: "Back to site",
    show: "Show password",
    hide: "Hide password",
    caps: "Caps Lock is on",
    remember: "Remember my email on this device",
    back: "Back",
    b1: "Encrypted connection",
    b2: "Two-step verification",
    b3: "Role-based access",
    eyebrow: "CONTROL CENTER"
  }
} as const;

const apiMessagesEn: Record<string, string> = {
  "أدخل البريد الإلكتروني وكلمة المرور.": "Enter your email and password.",
  "رمز التحقق غير صحيح.": "The verification code is incorrect.",
  "أدخل رمز التحقق من تطبيق المصادقة.": "Enter the verification code from your authenticator app.",
  "بيانات الدخول غير صحيحة.": "The sign-in details are incorrect.",
  "تعذر تسجيل الدخول حاليًا.": "Sign-in is not available right now."
};

/** The API route answers in Arabic; show the English text when the page is English. */
export function localizeApiMessage(locale: LoginLocale, message?: string): string | undefined {
  return locale === "en" && message ? apiMessagesEn[message] ?? message : message;
}
