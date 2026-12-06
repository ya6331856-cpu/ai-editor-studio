"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("recovery") === "1") {
      queueMicrotask(() => setRecovery(true));
    }
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!isSupabaseConfigured()) throw new Error("Account service abhi connect nahi hai.");
      const supabase = createClient();
      const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
      if (authError) throw authError;
      setSent(true);
      setMessage("Password reset link email par bhej diya gaya hai.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request complete nahi hui.");
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!isSupabaseConfigured()) throw new Error("Account service abhi connect nahi hai.");
      const supabase = createClient();
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) throw authError;
      setRecovery(false);
      setPassword("");
      setMessage("Password update ho gaya. Ab sign in kar sakte ho.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Password update nahi ho saka.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page auth-message-page">
      <section className="auth-panel">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <div className="auth-kicker">ACCOUNT RECOVERY</div>
        <h1>{recovery ? "Choose a new password." : "Reset your password."}</h1>
        <p className="auth-intro">
          {recovery
            ? "Use a strong password you do not use on other sites."
            : "We will send a secure reset link to your email address."}
        </p>
        <form className="auth-form" onSubmit={recovery ? updatePassword : requestReset}>
          {recovery ? (
            <>
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" minLength={8} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
            </>
          ) : (
            <>
              <label htmlFor="reset-email">Email address</label>
              <input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </>
          )}
          <button className="auth-submit" disabled={busy || sent}>
            {busy ? "Please wait…" : recovery ? "Update password" : "Send reset link"} <span>↗</span>
          </button>
        </form>
        {message && <p className="auth-message success" role="status">{message}</p>}
        {error && <p className="auth-message error" role="alert">{error}</p>}
        <p className="auth-back"><Link href="/login">← Back to sign in</Link></p>
      </section>
    </main>
  );
}
