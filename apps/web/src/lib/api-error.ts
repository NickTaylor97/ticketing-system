// The API returns either one message or an array of validation messages.
export function apiErrorMessage(body: unknown, fallback = ""): string {
  if (!body || typeof body !== "object" || !("message" in body))
    return fallback;
  const message = body.message;
  if (typeof message === "string") return message || fallback;
  if (Array.isArray(message)) {
    return (
      message.filter((item) => typeof item === "string").join(" ") || fallback
    );
  }
  return fallback;
}
