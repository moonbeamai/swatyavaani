"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  SUPPORTED_LANGUAGES,
  type LanguageMetadata,
  type SupportedLanguageCode,
} from "@/lib/types";

const STORAGE_KEY = "swasthyavaani_language";
const LANG_EVENT = "swasthyavaani-language-change";

interface LanguageContextValue {
  language: SupportedLanguageCode;
  setLanguage: (code: SupportedLanguageCode) => void;
  languageMeta: LanguageMetadata;
  languages: readonly LanguageMetadata[];
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

function isSupportedLanguage(value: string): value is SupportedLanguageCode {
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === value);
}

function subscribeLanguage(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(LANG_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(LANG_EVENT, handler);
  };
}

function getLanguageSnapshot(): SupportedLanguageCode {
  if (typeof window === "undefined") {
    return "kn-IN";
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // Ignore localStorage access errors
  }
  return "kn-IN";
}

function getServerLanguageSnapshot(): SupportedLanguageCode {
  return "kn-IN";
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );

  const setLanguage = useCallback((code: SupportedLanguageCode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
      window.dispatchEvent(new Event(LANG_EVENT));
    } catch {
      // Ignore localStorage write errors
    }
  }, []);

  const languageMeta = useMemo(() => {
    return (
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ??
      SUPPORTED_LANGUAGES[0]
    );
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      languageMeta,
      languages: SUPPORTED_LANGUAGES,
    }),
    [language, setLanguage, languageMeta]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
