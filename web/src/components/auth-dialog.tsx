"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type AuthDialogProps = {
  onClose: () => void;
  onAuthenticated: (user: User) => void;
};

export default function AuthDialog({ onClose, onAuthenticated }: AuthDialogProps) {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");
    const supabase = getSupabaseBrowserClient();

    if (!supabase) {
      setErrorMessage("Login setup is not complete yet. Please try again after the app configuration is finished.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: true },
    });
    setBusy(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setStep("otp");
    setNotice("If email OTP is enabled for this project, a 6-digit code will arrive in your inbox.");
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    const supabase = getSupabaseBrowserClient();

    if (!supabase) {
      setErrorMessage("Login setup is not complete yet.");
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: "email",
    });
    setBusy(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (!data.user) {
      setErrorMessage("We could not confirm your account. Please request a new code.");
      return;
    }

    onAuthenticated(data.user);
  }

  return (
    <div className="modal-backdrop auth-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="form-dialog auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close sign in">×</button>
        <div className="dialog-icon">↗</div>
        <div className="eyebrow">BIZBRIDGE ACCOUNT</div>
        <h2 id="auth-title">{step === "email" ? "Sign in or create an account." : "Enter your email code."}</h2>
        <p className="dialog-description">
          {step === "email"
            ? "You can explore BizBridge without logging in. Sign in only when you want to contact a business or create a listing."
            : "Enter the 6-digit code sent to " + email + "."}
        </p>

        {step === "email" ? (
          <form onSubmit={sendCode}>
            <label className="form-label">Email address
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </label>
            <button className="button button-primary form-submit" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send one-time code"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode}>
            <label className="form-label">6-digit code
              <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={token} onChange={(event) => setToken(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" />
            </label>
            <button className="button button-primary form-submit" type="submit" disabled={busy || token.length !== 6}>
              {busy ? "Verifying…" : "Verify and continue"}
            </button>
            <button className="auth-text-button" type="button" onClick={() => { setStep("email"); setToken(""); setNotice(""); setErrorMessage(""); }}>Use a different email</button>
          </form>
        )}

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
        <p className="auth-privacy">No marketing calls or messages are triggered by signing in. Your contact details are not shared with businesses just because you create an account.</p>
      </section>
    </div>
  );
}
