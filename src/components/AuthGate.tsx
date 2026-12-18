"use client";

import { createContext } from "react";
import { Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/hooks/useLang";
import { mutedText } from "@/lib/ui";
import SplashScreen from "@/components/SplashScreen";

export const FileImportContext = createContext(false);

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const t = useT();

  if (auth.status === "loading") {
    return <SplashScreen />;
  }

  if (auth.status === "error") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-10 text-center">
        <p className={mutedText}>{t("authLoadFailed")}</p>
        <button
          type="button"
          onClick={auth.retry}
          className="rounded-full bg-[var(--app-ink)] px-6 py-3 font-semibold text-[var(--app-canvas)]"
        >
          {t("tryAgain")}
        </button>
      </div>
    );
  }

  if (auth.status === "unauthorized") {
    return (
      <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
        <Lock className="text-[var(--tg-hint)]" size={36} strokeWidth={1.5} />
        <p className={mutedText}>{t("authGateHint")}</p>
      </div>
    );
  }

  return <FileImportContext.Provider value={auth.features.fileImport}>{children}</FileImportContext.Provider>;
}
