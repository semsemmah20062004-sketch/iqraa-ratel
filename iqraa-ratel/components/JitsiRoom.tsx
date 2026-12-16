"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (
      domain: string,
      options: {
        roomName: string;
        parentNode: HTMLElement;
        width?: string | number;
        height?: string | number;
        jwt?: string;
        userInfo?: { displayName?: string };
        configOverwrite?: Record<string, unknown>;
        interfaceConfigOverwrite?: Record<string, unknown>;
      }
    ) => { dispose: () => void };
  }
}

export default function JitsiRoom({
  sessionId,
  displayName,
}: {
  sessionId: string;
  displayName: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let api: { dispose: () => void } | null = null;
    let cancelled = false;

    const initialize = async () => {
      try {
        const response = await fetch(`/api/live/${sessionId}/token`, { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "تعذّر التحقق من صلاحية دخولك للحصة.");
        if (cancelled) return;

        const start = () => {
          if (cancelled || !containerRef.current || !window.JitsiMeetExternalAPI) return;
          api = new window.JitsiMeetExternalAPI("8x8.vc", {
            roomName: payload.roomName,
            jwt: payload.jwt,
            parentNode: containerRef.current,
            width: "100%",
            height: "100%",
            userInfo: { displayName },
            configOverwrite: {
              prejoinConfig: { enabled: true },
              startWithAudioMuted: true,
              startWithVideoMuted: true,
              disableDeepLinking: true,
              enableWelcomePage: false,
            },
            interfaceConfigOverwrite: {
              APP_NAME: "اقرأ ورتّل",
              MOBILE_APP_PROMO: false,
            },
          });
          setLoading(false);
        };

        if (window.JitsiMeetExternalAPI) {
          start();
        } else {
          const existing = document.querySelector<HTMLScriptElement>('script[data-jaas-api="true"]');
          const script = existing ?? document.createElement("script");
          if (!existing) {
            script.src = `https://8x8.vc/${payload.appId}/external_api.js`;
            script.async = true;
            script.dataset.jaasApi = "true";
            document.body.appendChild(script);
          }
          script.addEventListener("load", start, { once: true });
          script.addEventListener("error", () => {
            if (!cancelled) {
              setError("تعذّر تحميل غرفة الحصة. حدّثي الصفحة أو جرّبي متصفحاً آخر.");
              setLoading(false);
            }
          }, { once: true });
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "حدث خطأ أثناء فتح الحصة.");
          setLoading(false);
        }
      }
    };

    initialize();
    return () => {
      cancelled = true;
      api?.dispose();
    };
  }, [sessionId, displayName]);

  return (
    <div className="grid gap-3">
      {loading && <p className="rounded-xl bg-green-50 p-3 text-green-900">جارٍ تجهيز غرفة الحصة الآمنة…</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
      <div ref={containerRef} className="overflow-hidden rounded-2xl border bg-black" style={{ minHeight: "min(72vh, 760px)" }} />
      <p className="text-sm text-gray-500">اسمك الظاهر في الحصة: {displayName}. اسمحي للمتصفح باستخدام الكاميرا والميكروفون عند الطلب.</p>
    </div>
  );
}
