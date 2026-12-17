"use client";

import type { FormEvent, ReactNode } from "react";
import { saveLiveSessionAction } from "@/lib/admin-actions";

export default function LiveSessionForm({ children }: { children: ReactNode }) {
  function setBrowserTimezone(event: FormEvent<HTMLFormElement>) {
    const field = event.currentTarget.elements.namedItem("timezone_offset") as HTMLInputElement | null;
    if (field) field.value = String(new Date().getTimezoneOffset());
  }

  return (
    <form action={saveLiveSessionAction} onSubmit={setBrowserTimezone} className="space-y-6 rounded-3xl border border-[#e5dcc8] bg-white p-5 shadow-sm sm:p-8">
      <input type="hidden" name="timezone_offset" defaultValue="0" />
      {children}
    </form>
  );
}
