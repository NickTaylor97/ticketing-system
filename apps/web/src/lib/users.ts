import { apiErrorMessage } from "./api-error.ts";
import { authenticatedFetch } from "./authenticated-fetch.ts";

export interface CreateUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface UserResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
  updatedAt: string;
}

function isUser(value: unknown): value is UserResponse {
  if (!value || typeof value !== "object") return false;
  const user = value as Partial<UserResponse>;
  return (
    typeof user.id === "string" &&
    typeof user.email === "string" &&
    typeof user.firstName === "string" &&
    typeof user.lastName === "string"
  );
}

export async function getUser(
  userId: string,
  signal?: AbortSignal,
): Promise<UserResponse> {
  const response = await authenticatedFetch(
    `/api/users/${encodeURIComponent(userId)}`,
    { signal, cache: "no-store" },
  );
  if (!response.ok) throw new Error("Could not load your account.");
  const user: unknown = await response.json();
  if (!isUser(user) || user.id !== userId) {
    throw new Error("The server returned an unexpected account response.");
  }
  return user;
}

export async function loginUser(email: string): Promise<UserResponse> {
  let response: Response;
  try {
    response = await authenticatedFetch("/api/users/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
  } catch {
    throw new Error("Could not log in. Check your connection and try again.");
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      apiErrorMessage(
        body,
        response.status === 401
          ? "No account found with this email. Sign up first."
          : "Could not log in. Please try again.",
      ),
    );
  }
  if (!isUser(body)) {
    throw new Error("The server returned an unexpected login response.");
  }
  return body;
}

export async function createUser(
  payload: CreateUserRequest,
): Promise<UserResponse> {
  let response: Response;
  try {
    response = await authenticatedFetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email.trim(),
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        password: payload.password,
      }),
    });
  } catch {
    throw new Error(
      "Could not confirm whether your account was created. Check your connection before trying again.",
    );
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      apiErrorMessage(
        body,
        response.status === 409
          ? "An account with this email already exists."
          : "Could not create your account. Please try again.",
      ),
    );
  }
  if (!isUser(body)) {
    throw new Error(
      "The server returned an unexpected response. Your account may have been created; check before trying again.",
    );
  }
  return body;
}
