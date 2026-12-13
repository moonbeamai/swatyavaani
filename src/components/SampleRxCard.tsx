"use client";

export function SampleRxCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-white shadow-xs">
      {/* Clinic Header Strip */}
      <div className="border-b border-[#DADCE0] bg-[#F8F9FA] px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-extrabold tracking-tight text-[#174EA6]">
              SWASTHYA OPD CLINIC
            </p>
            <p className="text-xs font-semibold text-[#5F6368]">
              Dr. A. Sharma, MBBS, MD (General Medicine)
            </p>
          </div>
          <span className="rounded-full border border-[#DADCE0] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5F6368]">
            Sample Rx
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs font-medium text-[#5F6368]">
          <span>Patient: R. Gowda (64 yrs)</span>
          <span>OPD Reg: #SV-1042</span>
        </div>
      </div>

      {/* Rx Body */}
      <div className="px-4 py-3.5">
        <div className="mb-2 flex items-center gap-2">
          <svg
            viewBox="0 0 32 32"
            className="h-7 w-7 text-[#1A73E8]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M7 6v20M7 6h7.5a4.5 4.5 0 0 1 0 9H7m6.5 0L24 26m0-7-7 7"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-xs font-bold uppercase tracking-wider text-[#5F6368]">
            Prescribed Medicines
          </span>
        </div>

        <ol className="divide-y divide-[#DADCE0]/70 font-mono text-sm text-[#202124]">
          <li className="py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">1. Tab. Telma 40 mg</span>
              <span className="text-xs font-semibold text-[#5F6368]">
                x 30 days
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#5F6368]">
              1-0-0 (Before Breakfast)
            </p>
          </li>

          <li className="py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">2. Cap. Pan-D</span>
              <span className="text-xs font-semibold text-[#5F6368]">
                x 15 days
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#5F6368]">
              1-0-0 (AC — Empty Stomach)
            </p>
          </li>

          <li className="py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">3. Tab. Dolo 650</span>
              <span className="text-xs font-semibold text-[#5F6368]">
                x 3 days
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#5F6368]">
              1-0-1 (PC — After Food)
            </p>
          </li>

          <li className="py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">4. Tab. Atorva 10 mg</span>
              <span className="text-xs font-semibold text-[#5F6368]">
                x 30 days
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#5F6368]">
              0-0-1 (HS — Bedtime)
            </p>
          </li>
        </ol>

        <div className="mt-2 flex items-center justify-between border-t border-dashed border-[#DADCE0] pt-2.5 text-xs text-[#5F6368]">
          <span>Review after 15 days</span>
          <span className="font-semibold italic text-[#202124]">
            Sd/- Dr. A. Sharma
          </span>
        </div>
      </div>
    </div>
  );
}
