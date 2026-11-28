import { useEffect } from "react";
import { getEvents, presentEvent } from "@/lib/events";
import { useAsyncData } from "@/lib/use-async-data";

async function loadEvents(signal: AbortSignal) {
  return (await getEvents(signal)).map(presentEvent);
}

export function useEvents() {
  const { data, status, reload } = useAsyncData(loadEvents);
  useEffect(() => {
    const refresh = () => reload(true);
    window.addEventListener("event-approval-resolved", refresh);
    return () => window.removeEventListener("event-approval-resolved", refresh);
  }, [reload]);
  return { events: data ?? [], loadState: status, retry: () => reload() };
}
