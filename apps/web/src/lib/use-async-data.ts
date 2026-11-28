"use client";

import { useCallback, useEffect, useState } from "react";

export type LoadState = "loading" | "loaded" | "error";

// Pass a module-level function (or a memoized callback) so renders do not refetch.
export function useAsyncData<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [result, setResult] = useState<{
    data: T | null;
    status: LoadState;
    error: string;
  }>({ data: null, status: "loading", error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function run() {
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted) {
          setResult({ data, status: "loaded", error: "" });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            ...previous,
            status: "error",
            error:
              error instanceof Error
                ? error.message
                : "Could not load data. Please try again.",
          }));
        }
      }
    }
    void run();
    return () => controller.abort();
  }, [load, attempt]);

  const reload = useCallback((background = false) => {
    if (!background)
      setResult((previous) => ({ ...previous, status: "loading", error: "" }));
    setAttempt((value) => value + 1);
  }, []);

  return { ...result, reload };
}
