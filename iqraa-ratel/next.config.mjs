/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // الكاميرا والميكروفون مقيّدان بأصل الموقع ونطاق 8x8.vc فقط:
          // غرفة الحصة تعمل داخل إطار من 8x8.vc، وقيمة camera=() كانت تمنع
          // الإطار من الوصول إلى الكاميرا والميكروفون فتفشل الحصة الصوتية والمرئية.
          // بقية القدرات تبقى ممنوعة.
          {
            key: "Permissions-Policy",
            value: [
              'camera=(self "https://8x8.vc")',
              'microphone=(self "https://8x8.vc")',
              'display-capture=(self "https://8x8.vc")',
              "geolocation=()",
              "payment=()",
              "usb=()",
              "magnetometer=()",
              "gyroscope=()",
              "accelerometer=()",
            ].join(", "),
          },
          // سياسة محتوى محدودة عمداً: تمنع التأطير واستخدام <base> والكائنات،
          // دون تقييد السكربتات حتى لا تتعطل مشغلات يوتيوب و8x8.vc.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
