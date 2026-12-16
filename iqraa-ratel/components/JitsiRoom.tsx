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
        userInfo?: { displayName?: string };
        configOverwrite?: Record<string, unknown>;
        interfaceConfigOverwrite?: Record<string, unknown>;
      }
    ) => { dispose: () => void };
  }
}

export default function JitsiRoom({
  roomName,
  displayName,
}: {
  roomName: string;
  displayName: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let api: { dispose: () => void } | null = null;
    let cancelled = false;

    const start = () => {
      if (cancelled || !containerRef.current || !window.JitsiMeetExternalAPI) return;
      api = new window.JitsiMeetExternalAPI("meet.jit.si", {
        roomName,
        parentNode: containerRef.current,
        width: "100%",
        height: "100%",
        userInfo: { displayName },
        configOverwrite: {
          prejoinPageEnabled: true,
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          disableDeepLinking: true,
          enableWelcomePage: false,
        },
        interfaceConfigOverwrite: {
          APP_NAME: "اقرأ ورتّل",
          SHOW_JITSI_WATERMARK: false,
          SHOW_BRAND_WATERMARK: false,
          MOBILE_APP_PROMO: false,
        },
      });
    };

    if (window.JitsiMeetExternalAPI) {
      start();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-jitsi-api="true"]');
      const script = existing ?? document.createElement("script");
      if (!existing) {
        script.src = "https://meet.jit.si/external_api.js";
        script.async = true;
        script.dataset.jitsiApi = "true";
        document.body.appendChild(script);
      }
      script.addEventListener("load", start);
      script.addEventListener("error", () => setError("تعذّر تحميل غرفة الحصة. حدّثي الصفحة أو جرّبي متصفحاً آخر."));
    }

    return () => {
      cancelled = true;
      api?.dispose();
    };
  }, [roomName, displayName]);

  return (
    <div className="grid gap-3">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
      <div ref={containerRef} className="overflow-hidden rounded-2xl border bg-black" style={{ minHeight: "min(72vh, 760px)" }} />
      <p className="text-sm text-gray-500">اسمك الظاهر في الحصة: {displayName}. اسمحي للمتصفح باستخدام الكاميرا والميكروفون عند الطلب.</p>
    </div>
  );
}
