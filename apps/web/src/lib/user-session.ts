const sessionChanged = "user-session-changed";

export function getSessionUserId(): string | null {
  try {
    return window.sessionStorage.getItem("userId");
  } catch {
    return null;
  }
}

export function getServerUserId(): null {
  return null;
}

export function subscribeToUserSession(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (
      event.storageArea === window.sessionStorage &&
      (event.key === "userId" || event.key === null)
    )
      onChange();
  };
  window.addEventListener(sessionChanged, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(sessionChanged, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function storeUserSession(userId: string) {
  window.sessionStorage.setItem("userId", userId);
  window.dispatchEvent(new Event(sessionChanged));
}

export function clearUserSession() {
  window.sessionStorage.removeItem("userId");
  window.dispatchEvent(new Event(sessionChanged));
}
