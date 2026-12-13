"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  HeartPulse,
  MessageSquareHeart,
  Mic,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { speakText, stopSpeaking } from "@/lib/ttsClient";
import { getUiLabels } from "@/lib/uiLabels";
import type {
  HealthApiResponse,
  LanguageMetadata,
  SupportedLanguageCode,
} from "@/lib/types";

const CHOOSE_LANGUAGE_LABEL: Record<SupportedLanguageCode, string> = {
  "kn-IN": "ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ",
  "hi-IN": "अपनी भाषा चुनें",
  "ta-IN": "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
  "te-IN": "మీ భాషను ఎంచుకోండి",
  "ml-IN": "നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക",
  "mr-IN": "तुमची भाषा निवडा",
  "bn-IN": "আপনার ভাষা বেছে নিন",
  "en-IN": "Choose your language",
};

export default function HomePage() {
  const { language, setLanguage, languageMeta, languages } = useLanguage();
  const [showMoreLanguages, setShowMoreLanguages] = useState(false);
  const [health, setHealth] = useState<HealthApiResponse | null>(null);

  const primaryLanguages = languages.filter((item) => item.isPrimary);
  const secondaryLanguages = languages.filter((item) => !item.isPrimary);
  const isSecondaryActive = secondaryLanguages.some(
    (item) => item.code === language
  );
  const showExpandedLanguages = showMoreLanguages || isSecondaryActive;

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => (res.ok ? (res.json() as Promise<HealthApiResponse>) : null))
      .then((data) => {
        if (active && data) {
          setHealth(data);
        }
      })
      .catch(() => {
        // Ignore network check error and keep graceful badge fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLanguageSelect = (item: LanguageMetadata) => {
    setLanguage(item.code);
    void speakText(item.spokenLabel, item.code, 0.9);
  };

  const isLiveReady = Boolean(
    health && (health.geminiConfigured || health.sarvamConfigured)
  );
  const chooseLangLabel =
    CHOOSE_LANGUAGE_LABEL[language] || CHOOSE_LANGUAGE_LABEL["kn-IN"];
  const uiLabels = getUiLabels(language);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-white sm:border-x sm:border-[#DADCE0] sm:shadow-xl">
      {/* Sticky Clean White Google Header + 4-Colour Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DADCE0] bg-white/95 backdrop-blur-sm">
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="flex-1 bg-[#4285F4]" />
          <div className="flex-1 bg-[#EA4335]" />
          <div className="flex-1 bg-[#FBBC05]" />
          <div className="flex-1 bg-[#34A853]" />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] shadow-2xs">
              <HeartPulse
                className="h-6 w-6 text-[#1A73E8]"
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className="absolute -right-1 -bottom-1 flex gap-0.5 rounded-full border border-[#DADCE0] bg-white px-1 py-0.5 shadow-2xs"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#4285F4]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#EA4335]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#FBBC05]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#34A853]" />
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#202124]">
                SwasthyaVaani
              </h1>
              <p className="text-sm font-medium text-[#5F6368]">
                Voice Health Companion
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              health === null
                ? "border border-[#DADCE0] bg-[#F8F9FA] text-[#5F6368]"
                : isLiveReady
                  ? "bg-[#E6F4EA] text-[#137333]"
                  : "bg-[#FEF7E0] text-[#B06000]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                health === null
                  ? "bg-[#5F6368]"
                  : isLiveReady
                    ? "bg-[#1E8E3E]"
                    : "bg-[#F9AB00]"
              }`}
              aria-hidden="true"
            />
            {health === null
              ? "Checking..."
              : isLiveReady
                ? "Live Voice Ready"
                : "Demo Mode"}
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-5 px-4 py-5">
        {/* Audio-Assisted Language Picker */}
        <section
          aria-label="Language selection"
          className="rounded-2xl border border-[#DADCE0] bg-white p-4 shadow-2xs"
        >
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8]">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-bold text-[#202124]">
                  {chooseLangLabel}
                </p>
                <p className="text-xs font-semibold text-[#5F6368]">
                  Tap to hear &amp; switch ({languageMeta.englishName})
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMoreLanguages((prev) => !prev)}
              aria-expanded={showExpandedLanguages}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3 py-1 text-sm font-bold text-[#174EA6] hover:bg-[#E8F0FE]"
            >
              <span>More (+4)</span>
              {showExpandedLanguages ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {primaryLanguages.map((item) => {
              const selected = item.code === language;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleLanguageSelect(item)}
                  aria-pressed={selected}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-full border px-3 py-2 text-center transition active:scale-[0.98] ${
                    selected
                      ? "border-[#1A73E8] bg-[#1A73E8] text-white shadow-sm"
                      : "border-[#DADCE0] bg-[#F8F9FA] text-[#202124] hover:border-[#1A73E8]/50 hover:bg-[#E8F0FE]/50"
                  }`}
                >
                  <span className="text-lg font-extrabold leading-tight">
                    {item.nativeName}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      selected ? "text-white/90" : "text-[#5F6368]"
                    }`}
                  >
                    {item.englishName}
                  </span>
                </button>
              );
            })}
          </div>

          {showExpandedLanguages && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#DADCE0] pt-3">
              {secondaryLanguages.map((item) => {
                const selected = item.code === language;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleLanguageSelect(item)}
                    aria-pressed={selected}
                    className={`flex min-h-[50px] flex-col items-center justify-center rounded-full border px-3 py-2 text-center transition active:scale-[0.98] ${
                      selected
                        ? "border-[#1A73E8] bg-[#1A73E8] text-white shadow-sm"
                        : "border-[#DADCE0] bg-[#F8F9FA] text-[#202124] hover:border-[#1A73E8]/50 hover:bg-[#E8F0FE]/50"
                    }`}
                  >
                    <span className="text-base font-extrabold leading-tight">
                      {item.nativeName}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        selected ? "text-white/90" : "text-[#5F6368]"
                      }`}
                    >
                      {item.englishName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Three Giant Stacked Google Action Cards */}
        <section
          aria-label="Main healthcare actions"
          className="flex flex-col gap-3.5"
        >
          <Link
            href="/symptoms"
            onClick={() => stopSpeaking()}
            className="flex min-h-[92px] w-full items-center gap-4 rounded-2xl border border-[#DADCE0] border-l-4 border-l-[#1E8E3E] bg-white p-5 text-left shadow-2xs transition active:scale-[0.985] hover:border-[#1E8E3E]/50 hover:shadow-sm"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E6F4EA] text-[#1E8E3E]">
              <Mic className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-extrabold leading-snug text-[#202124]">
                {uiLabels.home.symptomsTitle}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-[#5F6368]">
                {uiLabels.home.symptomsEnglishSub}
              </p>
            </div>
            <ChevronRight
              className="h-6 w-6 shrink-0 text-[#5F6368]"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/chat"
            onClick={() => stopSpeaking()}
            className="flex min-h-[92px] w-full items-center gap-4 rounded-2xl border border-[#DADCE0] border-l-4 border-l-[#1A73E8] bg-white p-5 text-left shadow-2xs transition active:scale-[0.985] hover:border-[#1A73E8]/50 hover:shadow-sm"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8F0FE] text-[#1A73E8]">
              <MessageSquareHeart className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-extrabold leading-snug text-[#202124]">
                {uiLabels.home.chatTitle}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-[#5F6368]">
                {uiLabels.home.chatEnglishSub}
              </p>
            </div>
            <ChevronRight
              className="h-6 w-6 shrink-0 text-[#5F6368]"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/prescription"
            onClick={() => stopSpeaking()}
            className="flex min-h-[92px] w-full items-center gap-4 rounded-2xl border border-[#DADCE0] border-l-4 border-l-[#F9AB00] bg-white p-5 text-left shadow-2xs transition active:scale-[0.985] hover:border-[#F9AB00]/60 hover:shadow-sm"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FEF7E0] text-[#F9AB00]">
              <FileText className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-extrabold leading-snug text-[#202124]">
                {uiLabels.home.rxTitle}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-[#5F6368]">
                {uiLabels.home.rxEnglishSub}
              </p>
            </div>
            <ChevronRight
              className="h-6 w-6 shrink-0 text-[#5F6368]"
              aria-hidden="true"
            />
          </Link>
        </section>

        {/* Bottom Try Sample Demo Card */}
        <section
          aria-label="Try sample demo"
          className="mt-auto rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4"
        >
          <div className="mb-3 flex items-center gap-2">
            <Sparkles
              className="h-5 w-5 shrink-0 text-[#1A73E8]"
              aria-hidden="true"
            />
            <h2 className="text-base font-extrabold text-[#202124]">
              Try Sample Demo (1-Tap)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              href="/symptoms?demo=symptom"
              onClick={() => stopSpeaking()}
              className="flex min-h-[54px] items-center justify-center rounded-full border border-[#1A73E8]/20 bg-[#E8F0FE] px-4 py-2.5 text-center text-base font-bold text-[#174EA6] transition active:scale-[0.98] hover:bg-[#D2E3FC]"
            >
              Sample Kannada Symptom
            </Link>

            <Link
              href="/prescription?demo=rx"
              onClick={() => stopSpeaking()}
              className="flex min-h-[54px] items-center justify-center rounded-full border border-[#F9AB00]/35 bg-[#FEF7E0] px-4 py-2.5 text-center text-base font-bold text-[#B06000] transition active:scale-[0.98] hover:bg-[#FEEFC3]"
            >
              Sample Prescription
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
