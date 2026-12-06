"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!isSupabaseConfigured()) {
      setError("Account service abhi connect nahi hai. Backend setup complete hone ke baad signup shuru hoga.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();

      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (authError) throw authError;
        if (data.session) {
          router.replace("/");
        } else {
          setMessage("Verification link tumhare email par bhej diya gaya hai. Inbox aur spam folder check karo.");
        }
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

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <div className="auth-kicker">YOUR SPACE. YOUR PEOPLE.</div>
        <h1>{mode === "signup" ? "Join the conversation." : "Welcome back."}</h1>
        <p className="auth-intro">
          {mode === "signup"
            ? "Create your account and start building your community."
            : "Sign in to continue to your FutureNet community."}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="Account action">
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); setError(""); }}>Create account</button>
          <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setMessage(""); setError(""); }}>Sign in</button>
        </div>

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

        {message && <p className="auth-message success" role="status">{message}</p>}
        {error && <p className="auth-message error" role="alert">{error}</p>}

        <p className="auth-legal">
          Account registration will open after FutureNet publishes its Terms and Privacy Policy.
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
