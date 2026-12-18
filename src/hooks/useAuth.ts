"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/apiClient";

const AUTH_TIMEOUT_MS = 12_000;

type AuthState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "unauthorized" }
  | { status: "authorized"; telegramId: string; features: { events: boolean; fileImport: boolean } };

export function useAuth(): AuthState & { retry: () => void } {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
    apiFetch("/api/me", { signal: controller.signal, cache: "no-store" })
      .then((data) => {
        if (!cancelled) setState({ status: "authorized", ...data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({ status: error instanceof ApiError && error.status === 401 ? "unauthorized" : "error" });
        }
      })
      .finally(() => {
        window.clearTimeout(timeout);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  return {
    ...state,
    retry: () => {
      setState({ status: "loading" });
      setAttempt((current) => current + 1);
    },
  };
}
