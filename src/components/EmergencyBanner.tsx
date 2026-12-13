"use client";

import { AlertTriangle, PhoneCall } from "lucide-react";

interface EmergencyBannerProps {
  reason?: string;
}

export function EmergencyBanner({ reason }: EmergencyBannerProps) {
  return (
    <section
      role="alert"
      aria-live="assertive"
      className="w-full rounded-2xl border border-[#C5221F] bg-[#D93025] p-4 text-white shadow-md"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#D93025] shadow-xs">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            Urgent Medical Warning
          </h2>
          <p className="mt-1 text-base font-medium leading-snug text-white/95">
            {reason ||
              "Serious symptoms were detected. Please seek immediate emergency medical help."}
          </p>
        </div>
      </div>

      <a
        href="tel:108"
        className="mt-4 flex min-h-[60px] w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-3 text-xl font-extrabold text-[#D93025] shadow-sm transition active:scale-[0.98] hover:bg-[#FCE8E6]"
      >
        <PhoneCall className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>Call 108 Ambulance</span>
      </a>
    </section>
  );
}
