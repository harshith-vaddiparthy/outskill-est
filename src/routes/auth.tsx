import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Field } from "@/components/crm/bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" } =>
    search["mode"] === "signup" ? { mode: "signup" } : {},
  head: () => pageHead("Sign in", "Sign in to your studio or create a new one."),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const COPY: Record<Mode, { title: string; description: string; submit: string }> = {
  signin: { title: "Welcome back", description: "Sign in to your studio.", submit: "Sign in" },
  signup: {
    title: "Create your studio",
    description: "Set up your own private workspace.",
    submit: "Create studio",
  },
  forgot: {
    title: "Reset your password",
    description: "We'll email you a link to set a new one.",
    submit: "Send reset link",
  },
};

function AuthPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [studio, setStudio] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function signInWithGoogle() {
    setGooglePending(true);
    setError("");
    setNotice("");
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (data.session) await navigate({ to: "/dashboard", replace: true });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Google sign-in failed. Please try again.",
      );
    } finally {
      setGooglePending(false);
    }
  }

  async function submit() {
    setPending(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signin") {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        await navigate({ to: "/dashboard" });
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { studio_name: studio.trim() },
          },
        });
        if (result.error) throw result.error;
        if (result.data.session) await navigate({ to: "/dashboard" });
        else
          setNotice("Check your email and click the link to confirm your account, then sign in.");
      } else {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw result.error;
        setNotice("If that email has an account, a reset link is on its way.");
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  const copy = COPY[mode];
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-10">
      <Link to="/" className="text-lg font-semibold tracking-tight">
        Studiodesk
      </Link>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{copy.title}</CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {mode !== "forgot" ? (
            <div className="mb-4 grid gap-4">
              <Button
                type="button"
                variant="outline"
                disabled={pending || googlePending}
                onClick={() => void signInWithGoogle()}
                className="h-10 w-full gap-2.5 border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F] dark:border-[#8E918F] dark:bg-[#131314] dark:text-[#E3E3E3] dark:hover:bg-[#242424]"
              >
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="size-[18px] shrink-0"
                >
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                {googlePending ? "Connecting to Google…" : "Continue with Google"}
              </Button>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or continue with email
                <span className="h-px flex-1 bg-border" />
              </div>
            </div>
          ) : null}
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            {mode === "signup" ? (
              <Field label="Studio name" htmlFor="auth-studio">
                <Input
                  id="auth-studio"
                  value={studio}
                  onChange={(e) => setStudio(e.target.value)}
                  required
                  maxLength={80}
                />
              </Field>
            ) : null}
            <Field label="Email" htmlFor="auth-email">
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>
            {mode === "forgot" ? null : (
              <Field label="Password" htmlFor="auth-password">
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </Field>
            )}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="text-sm text-muted-foreground">
                {notice}
              </p>
            ) : null}
            <Button type="submit" disabled={pending || googlePending}>
              {pending ? "Please wait…" : copy.submit}
            </Button>
          </form>
          <div className="mt-4 grid gap-1 text-center text-sm text-muted-foreground">
            {mode === "signin" ? (
              <>
                <button
                  type="button"
                  className="hover:text-foreground hover:underline"
                  onClick={() => switchMode("forgot")}
                >
                  Forgot your password?
                </button>
                <button
                  type="button"
                  className="hover:text-foreground hover:underline"
                  onClick={() => switchMode("signup")}
                >
                  New here? Create your studio
                </button>
              </>
            ) : (
              <button
                type="button"
                className="hover:text-foreground hover:underline"
                onClick={() => switchMode("signin")}
              >
                Back to sign in
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
