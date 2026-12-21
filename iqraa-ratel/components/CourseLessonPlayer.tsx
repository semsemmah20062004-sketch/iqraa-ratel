"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { completeCourseLessonAction } from "@/lib/course-actions";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<any> | null = null;

function loadYouTubeApi(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      if (settled || !window.YT?.Player) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(window.YT);
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      youtubeApiPromise = null;
      reject(new Error("تعذّر تحميل مشغل يوتيوب. حدّثي الصفحة وحاولي مرة أخرى."));
    };
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      finish();
    };

    const existing = document.getElementById("youtube-iframe-api") as HTMLScriptElement | null;
    if (!existing) {
      const script = document.createElement("script");
      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = fail;
      document.head.appendChild(script);
    }

    const startedAt = Date.now();
    const poll = () => {
      if (settled) return;
      if (window.YT?.Player) return finish();
      if (Date.now() - startedAt > 15000) return fail();
      timer = setTimeout(poll, 100);
    };
    poll();
  });

  return youtubeApiPromise;
}

export default function CourseLessonPlayer({
  courseId,
  lessonId,
  videoId,
  title,
  completed,
}: {
  courseId: string;
  lessonId: string;
  videoId: string;
  title: string;
  completed: boolean;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const savedRef = useRef(completed);

  useEffect(() => {
    let disposed = false;
    let player: any;
    loadYouTubeApi()
      .then((YT) => {
        if (disposed || !mountRef.current) return;
        player = new YT.Player(mountRef.current, {
          videoId,
          playerVars: { enablejsapi: 1, origin: window.location.origin, rel: 0 },
          events: {
            onStateChange: async (event: any) => {
              if (event.data !== YT.PlayerState.ENDED || savedRef.current || disposed) return;
              savedRef.current = true;
              setSaving(true);
              setMessage("تم إنهاء الدرس، جارٍ حفظ تقدمك...");
              try {
                await completeCourseLessonAction(courseId, lessonId);
                if (!disposed) {
                  setMessage("تم حفظ إكمال الدرس. جارٍ فتح الدرس التالي...");
                  router.refresh();
                }
              } catch (error) {
                savedRef.current = false;
                if (!disposed) setMessage(error instanceof Error ? error.message : "تعذر تسجيل إكمال الدرس.");
              } finally {
                if (!disposed) setSaving(false);
              }
            },
          },
        });
      })
      .catch((error) => {
        if (!disposed) setMessage(error instanceof Error ? error.message : "تعذّر تحميل الفيديو.");
      });

    return () => {
      disposed = true;
      try { player?.destroy(); } catch { /* Player may not have initialized. */ }
    };
  }, [courseId, lessonId, videoId, router]);

  return (
    <div className="mt-4">
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        <div ref={mountRef} className="h-full w-full" title={title} />
      </div>
      {completed ? <p className="mt-2 text-sm text-green-700">✓ تم إكمال هذا الدرس</p> : null}
      {saving || message ? <p aria-live="polite" className="mt-2 text-sm text-green-700">{message || "جارٍ حفظ التقدم..."}</p> : null}
      <p className="mt-1 text-xs text-gray-500">يُسجَّل الإكمال عند وصول مشغل يوتيوب إلى نهاية الفيديو؛ وقد لا يمنع ذلك التخطي اليدوي إلى النهاية.</p>
    </div>
  );
}
