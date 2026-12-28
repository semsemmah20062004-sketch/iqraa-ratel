import type { Config } from "tailwindcss";

/**
 * إعداد Tailwind المقتصر على لوحة الإدارة.
 * - preflight معطّل: لا نريد إعادة ضبط عامة تغيّر شكل صفحات الموقع الحالية.
 * - container معطّل: يتعارض مع صنف .container الموجود في globals.css.
 * - content يشمل كل الملفات حتى تُولَّد الأصناف التي تستخدمها مكوّنات الإدارة،
 *   لكن ملف CSS الناتج يُستورد من app/admin/layout.tsx فقط.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  corePlugins: {
    preflight: false,
    container: false,
  },
  theme: { extend: {} },
  plugins: [],
};

export default config;
