"use client";

import { useUserId } from "@/lib/use-user-id";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { createUser, getUser, loginUser, type UserResponse } from "@/lib/users";
import { clearUserSession, storeUserSession } from "@/lib/user-session";
import dynamic from "next/dynamic";

const ApprovalsInbox = dynamic(() => import("./ApprovalsInbox"));

export default function AuthControls() {
  const [mode, setMode] = useState<"login" | "signup" | null>(null);
  const userId = useUserId();
  const signedIn = Boolean(userId);
  const [sessionError, setSessionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdUser, setCreatedUser] = useState<UserResponse | null>(null);
  const [sessionUser, setSessionUser] = useState<UserResponse | null>(null);
  const submissionInFlight = useRef(false);
  const isSignup = mode === "signup";
  const accountName =
    sessionUser?.id === userId
      ? `${sessionUser.firstName} ${sessionUser.lastName}`.trim()
      : "Account";

  useEffect(() => {
    if (!userId || sessionUser?.id === userId) return;
    const controller = new AbortController();
    getUser(userId, controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setSessionUser(user);
      })
      .catch(() => {
        // Keep the account controls usable if the profile is temporarily unavailable.
      });
    return () => controller.abort();
  }, [userId, sessionUser?.id]);

  function logout() {
    try {
      clearUserSession();
      setSessionUser(null);
      setSessionError("");
    } catch {
      setSessionError(
        "Could not clear your session. Check that browser storage is available and try again.",
      );
    }
  }

  function changeMode(next: typeof mode) {
    if (submissionInFlight.current) return;
    setMode(next);
    setError("");
    setCreatedUser(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInFlight.current || createdUser) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const firstName = String(values.get("firstName") ?? "").trim();
    const lastName = String(values.get("lastName") ?? "").trim();
    if (isSignup && (!firstName || !lastName)) {
      setError(
        "Enter your first and last name. Names cannot contain only spaces.",
      );
      return;
    }

    submissionInFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      const email = String(values.get("email") ?? "").trim();
      const user = isSignup
        ? await createUser({
            email,
            firstName,
            lastName,
            password: String(values.get("password") ?? ""),
          })
        : await loginUser(email);
      if (isSignup) {
        form.reset();
        setCreatedUser(user);
      }
      setSessionUser(user);
      try {
        storeUserSession(user.id);
        setSessionError("");
        if (!isSignup) {
          form.reset();
          setMode(null);
        }
      } catch {
        setSessionError(
          isSignup
            ? "Your account was created, but this browser could not save your session."
            : "Your account was found, but this browser could not save your session.",
        );
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not complete your request. Please try again.",
      );
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <>
      <Stack
        direction="row"
        useFlexGap
        spacing={1}
        sx={{
          alignItems: "center",
          flexWrap: "wrap",
          justifyContent: "flex-end",
        }}
      >
        {signedIn ? (
          <>
            <ApprovalsInbox key={userId} />
            <Typography
              variant="body2"
              color="text.secondary"
              noWrap
              role="status"
              title={accountName}
              sx={{
                maxWidth: { xs: 100, sm: 180 },
              }}
            >
              {accountName}
            </Typography>
            <Button color="inherit" onClick={logout}>
              Log out
            </Button>
          </>
        ) : (
          <>
            <Button color="inherit" onClick={() => changeMode("login")}>
              Log in
            </Button>
            <Button variant="contained" onClick={() => changeMode("signup")}>
              Sign up
            </Button>
          </>
        )}
      </Stack>
      {sessionError && mode === null && (
        <Alert severity="warning">{sessionError}</Alert>
      )}
      <Dialog
        open={mode !== null}
        onClose={() => changeMode(null)}
        aria-labelledby="auth-title"
        aria-describedby="auth-description"
        maxWidth="xs"
        fullWidth
      >
        <form key={mode} onSubmit={submit} aria-busy={submitting}>
          <DialogTitle id="auth-title">
            {createdUser
              ? "Account created."
              : isSignup
                ? "Join the good times."
                : "Welcome back."}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {createdUser ? (
                <Alert severity="success" id="auth-description" role="status">
                  Your account for {createdUser.email} has been created.
                  {userId && " You are now signed in for this browser tab."}
                </Alert>
              ) : (
                <>
                  <Alert severity="info" id="auth-description">
                    {isSignup
                      ? "Proof of concept: use made-up details and a dummy password. Sign-up saves your account details."
                      : "Demo login: enter the email of an existing account. No password is checked."}
                  </Alert>
                  {isSignup && (
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                      <TextField
                        name="firstName"
                        label="First name"
                        autoComplete="given-name"
                        required
                        fullWidth
                        disabled={submitting}
                        slotProps={{ htmlInput: { maxLength: 100 } }}
                      />
                      <TextField
                        name="lastName"
                        label="Last name"
                        autoComplete="family-name"
                        required
                        fullWidth
                        disabled={submitting}
                        slotProps={{ htmlInput: { maxLength: 100 } }}
                      />
                    </Stack>
                  )}
                  <TextField
                    name="email"
                    label="Email address"
                    type="email"
                    autoComplete="email"
                    required
                    fullWidth
                    disabled={submitting}
                    slotProps={{ htmlInput: { maxLength: 254 } }}
                  />
                  {isSignup && (
                    <TextField
                      name="password"
                      label="Password"
                      type="password"
                      autoComplete="new-password"
                      required
                      fullWidth
                      disabled={submitting}
                      slotProps={{
                        htmlInput: { minLength: 15, maxLength: 128 },
                      }}
                      helperText="Use a dummy password of 15–128 characters."
                    />
                  )}
                  {error && <Alert severity="error">{error}</Alert>}
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={submitting}
                  >
                    {submitting
                      ? isSignup
                        ? "Creating account…"
                        : "Logging in…"
                      : isSignup
                        ? "Create account"
                        : "Log in"}
                  </Button>
                </>
              )}
              {sessionError && <Alert severity="warning">{sessionError}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions
            sx={{
              px: 3,
              pb: 2,
              justifyContent: createdUser ? "flex-end" : "space-between",
            }}
          >
            {!createdUser && (
              <Button
                disabled={submitting}
                onClick={() => changeMode(isSignup ? "login" : "signup")}
              >
                {isSignup ? "Already a member? Log in" : "New here? Sign up"}
              </Button>
            )}
            <Button
              color="inherit"
              disabled={submitting}
              onClick={() => changeMode(null)}
            >
              {createdUser ? "Done" : "Cancel"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
