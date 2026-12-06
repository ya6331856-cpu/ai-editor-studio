"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setOtpStep(false);
    setOtp("");
    setMessage("");
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (mode === "signup") {
      setError("New account registration is temporarily paused until the Terms and Privacy Policy are published.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setError("Account service abhi connect nahi hai. Backend setup complete hone ke baad sign-in available hoga.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();

      if (mode === "signup") {
        const { error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });

        if (authError) throw authError;
        setOtpStep(true);
        setMessage("6-digit verification code tumhare email par bhej diya gaya hai. Inbox aur spam folder check karo.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.replace("/");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Kuch galat ho gaya. Dobara try karo.");
    } finally {
      setBusy(false);
    }
  }

  async function verifySignupOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!/^\d{6}$/.test(otp)) {
      setError("6-digit code enter karo.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp,
        type: "signup",
      });
      if (authError) throw authError;
      router.replace("/profile/setup");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Code verify nahi ho saka. Dobara try karo.");
    } finally {
      setBusy(false);
    }
  }

  async function resendSignupOtp() {
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (authError) throw authError;
      setMessage("Naya 6-digit code bhej diya gaya hai.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Code resend nahi ho saka.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <div className="auth-kicker">YOUR SPACE. YOUR PEOPLE.</div>
        <h1>{otpStep ? "Verify your email." : mode === "signup" ? "Join the conversation." : "Welcome back."}</h1>
        <p className="auth-intro">
          {otpStep
            ? `Enter the 6-digit code sent to ${email.trim()}.`
            : mode === "signup"
              ? "Create your account and start building your community."
              : "Sign in to continue to your FutureNet community."}
        </p>

        {!otpStep && (
          <div className="auth-tabs" role="tablist" aria-label="Account action">
            <button type="button" role="tab" aria-selected={false} disabled title="Sign-up will open after the Terms and Privacy Policy are published.">Sign-up paused</button>
            <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => changeMode("signin")}>Sign in</button>
          </div>
        )}

        {otpStep ? (
          <form className="auth-form" onSubmit={verifySignupOtp}>
            <label htmlFor="signup-otp">6-digit email code</label>
            <input id="signup-otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" />
            <button className="auth-submit" type="submit" disabled={busy || otp.length !== 6}>
              {busy ? "Verifying…" : "Verify email"} <span>↗</span>
            </button>
            <button className="auth-secondary" type="button" onClick={resendSignupOtp} disabled={busy}>Resend code</button>
            <button className="auth-secondary" type="button" onClick={() => { setOtpStep(false); setOtp(""); setMessage(""); setError(""); }}>Change email</button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <label htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
            {mode === "signin" && <div className="auth-forgot"><Link href="/auth/reset-password">Forgot password?</Link></div>}
            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait…" : mode === "signup" ? "Create my account" : "Sign in"}
              <span>↗</span>
            </button>
          </form>
        )}

        {message && <p className="auth-message success" role="status">{message}</p>}
        {error && <p className="auth-message error" role="alert">{error}</p>}

        <p className="auth-legal">
          Account creation is temporarily paused until the Terms and Privacy Policy are published. Existing members can still sign in.
        </p>
        <p className="auth-back"><Link href="/">← Back to preview</Link></p>
      </section>
      <aside className="auth-aside">
        <div className="auth-glow" />
        <span className="eyebrow">FUTURENET LABS</span>
        <h2>A more thoughtful place to connect.</h2>
        <p>Share what matters, find your people, and let your ideas travel further.</p>
        <div className="auth-aside-note"><span>✦</span><div><strong>Made for people and creators</strong><small>One community, more ways to create.</small></div></div>
      </aside>
    </main>
  );
}
