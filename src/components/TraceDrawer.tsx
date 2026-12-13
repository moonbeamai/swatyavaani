"use client";

import { useState } from "react";
import {
  Activity,
  CheckCircle2,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type { SwasthyaTrace } from "@/lib/types";

interface TraceDrawerProps {
  trace: SwasthyaTrace;
}

export function TraceDrawer({ trace }: TraceDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex justify-center pt-2 pb-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-4 py-1.5 text-sm font-semibold text-[#5F6368] shadow-2xs transition hover:border-[#1A73E8]/40 hover:bg-[#E8F0FE] hover:text-[#174EA6]"
        >
          <Activity className="h-4 w-4 text-[#1A73E8]" aria-hidden="true" />
          <span>Safety &amp; Logic Trace</span>
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Safety and Logic Trace"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[#DADCE0] bg-white p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DADCE0] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-[#202124]">
                  Safety &amp; Logic Trace
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close trace drawer"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8F9FA] text-[#5F6368] hover:bg-[#E8F0FE] hover:text-[#202124]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-base">
              <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                <dt className="text-sm font-semibold text-[#5F6368]">
                  STT Engine
                </dt>
                <dd className="font-mono text-sm font-bold text-[#202124]">
                  {trace.stt_engine}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                <dt className="text-sm font-semibold text-[#5F6368]">
                  LLM Engine
                </dt>
                <dd className="font-mono text-sm font-bold text-[#202124]">
                  {trace.llm_engine}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                <dt className="text-sm font-semibold text-[#5F6368]">
                  Red-Flag Check
                </dt>
                <dd className="inline-flex items-center gap-1.5 text-sm font-bold">
                  {trace.deterministic_red_flag ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8E6] px-2.5 py-0.5 text-[#C5221F]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Triggered (108 Alert)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EA] px-2.5 py-0.5 text-[#137333]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Clear
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                <dt className="text-sm font-semibold text-[#5F6368]">
                  Non-Diagnosis Guard
                </dt>
                <dd className="inline-flex items-center gap-1.5 text-sm font-bold">
                  {trace.safety_checks_passed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EA] px-2.5 py-0.5 text-[#137333]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Passed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF7E0] px-2.5 py-0.5 text-[#B06000]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Rewritten Safely
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                <dt className="text-sm font-semibold text-[#5F6368]">
                  Rx Dictionary Matches
                </dt>
                <dd className="font-mono text-sm font-bold text-[#174EA6]">
                  {trace.rx_verified_count} verified
                </dd>
              </div>

              {trace.image_quality && (
                <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                  <dt className="text-sm font-semibold text-[#5F6368]">
                    Photo Quality
                  </dt>
                  <dd className="font-mono text-xs font-bold text-[#202124]">
                    B:{trace.image_quality.brightness} · S:
                    {trace.image_quality.sharpness}{" "}
                    <span
                      className={
                        trace.image_quality.isQualityOk
                          ? "text-[#137333]"
                          : "text-[#B06000]"
                      }
                    >
                      ({trace.image_quality.isQualityOk ? "OK" : trace.image_quality.issue || "Warn"})
                    </span>
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-[#DADCE0]/60 bg-[#F8F9FA] px-3.5 py-2.5">
                <dt className="text-sm font-semibold text-[#5F6368]">Latency</dt>
                <dd className="font-mono text-sm font-bold text-[#202124]">
                  {trace.latency_ms} ms
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </>
  );
}
