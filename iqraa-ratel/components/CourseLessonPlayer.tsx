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

function loadYouTubeApi(): Promise<any> {
  if (typeof window !== "undefined" && window.YT?.Player) return Promise.resolve(window.YT);
  return new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    if (!document.getElementById("youtube-iframe-api")) {
      const script = document.createElement("script");
      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(script);
    }
  });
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
    loadYouTubeApi().then((YT) => {
      if (disposed || !mountRef.current) return;
      player = new YT.Player(mountRef.current, {
        videoId,
        playerVars: {
          enablejsapi: 1,
          origin: window.location.origin,
          rel: 0,
        },
        events: {
          onStateChange: async (event: any) => {
            if (event.data !== YT.PlayerState.ENDED || savedRef.current || disposed) return;
            savedRef.current = true;
            setSaving(true);
            setMessage("تم إنهاء الدرس، جارٍ فتح الدرس التالي...");
            try {
              await completeCourseLessonAction(courseId, lessonId);
              router.refresh();
            } catch (error) {
              savedRef.current = false;
              setMessage(error instanceof Error ? error.message : "تعذر تسجيل إكمال الدرس.");
            } finally {
              setSaving(false);
            }
          },
        },
      });
    });
    return () => {
      disposed = true;
      try { player?.destroy(); } catch { /* player may not have initialized */ }
    };
  }, [courseId, lessonId, videoId, router]);

  return (
    <div className="mt-4">
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        <div ref={mountRef} className="h-full w-full" title={title} />
      </div>
      {completed ? <p className="mt-2 text-sm text-green-700">✓ تم إكمال هذا الدرس</p> : null}
      {saving || message ? <p aria-live="polite" className="mt-2 text-sm text-green-700">{message || "جارٍ حفظ التقدم..."}</p> : null}
    </div>
  );
}
