"use client";

import { useSyncExternalStore } from "react";
import {
  getServerUserId,
  getSessionUserId,
  subscribeToUserSession,
} from "./user-session";

export function useUserId() {
  return useSyncExternalStore(
    subscribeToUserSession,
    getSessionUserId,
    getServerUserId,
  );
}
