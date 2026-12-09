"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type AuthDialogProps = {
  onClose: () => void;
  onAuthenticated: (user: User) => void;
};

function normalizePhoneNumber(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, "");
  if (/^[6-9]\d{9}$/.test(compact)) return `+91${compact}`;
  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
  return null;
}

export default function AuthDialog({ onClose, onAuthenticated }: AuthDialogProps) {
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");

    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
      setErrorMessage("Enter a valid mobile number with country code, such as +91 98765 43210.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Login setup is not complete yet. Please try again after the app configuration is finished.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone: normalizedPhone,
      options: { shouldCreateUser: true },
    });
    setBusy(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setPhone(normalizedPhone);
    setStep("otp");
    setNotice(`A 6-digit verification code has been requested for ${normalizedPhone}. SMS delivery depends on the project's phone provider configuration.`);
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    const normalizedPhone = normalizePhoneNumber(phone);
    const supabase = getSupabaseBrowserClient();

    if (!supabase || !normalizedPhone) {
      setErrorMessage("Your login session could not be prepared. Please enter your mobile number again.");
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.verifyOtp({
      phone: normalizedPhone,
      token: token.trim(),
      type: "sms",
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
        <h2 id="auth-title">{step === "phone" ? "Sign in with your mobile." : "Enter your SMS code."}</h2>
        <p className="dialog-description">
          {step === "phone"
            ? "Explore BizBridge without logging in. Use your mobile number only when you want to contact a business or create a listing."
            : `Enter the 6-digit code sent to ${phone}.`}
        </p>

        {step === "phone" ? (
          <form onSubmit={sendCode}>
            <label className="form-label">Mobile number
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98765 43210"
                aria-describedby="auth-phone-help"
              />
            </label>
            <p id="auth-phone-help" className="auth-notice">Include your country code. Indian 10-digit mobile numbers are also accepted.</p>
            <button className="button button-primary form-submit" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode}>
            <label className="form-label">6-digit OTP
              <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={token} onChange={(event) => setToken(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" />
            </label>
            <button className="button button-primary form-submit" type="submit" disabled={busy || token.length !== 6}>
              {busy ? "Verifying…" : "Verify and continue"}
            </button>
            <button className="auth-text-button" type="button" onClick={() => { setStep("phone"); setToken(""); setNotice(""); setErrorMessage(""); }}>Change mobile number</button>
          </form>
        )}

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
        <p className="auth-privacy">No marketing calls or messages are triggered by signing in. Your mobile number is not shared with businesses just because you create an account.</p>
      </section>
    </div>
  );
}
