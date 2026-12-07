"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) {
        if (active) { setNotice("Account service abhi connected nahi hai."); setLoading(false); }
        return;
      }
      const db = createClient();
      const { data: { user }, error } = await db.auth.getUser();
      if (!active) return;
      if (error || !user) { router.replace("/login"); return; }
      setEmail(user.email ?? "");
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    if (!isSupabaseConfigured() || busy) return;
    setBusy(true);
    const { error } = await createClient().auth.signOut();
    if (error) { setNotice("Sign out nahi ho paaya. Dobara try karo."); setBusy(false); return; }
    router.replace("/login");
    router.refresh();
  }

  if (loading) return <main className="settings-page"><p className="settings-loading">Loading account settings…</p></main>;

  return <main className="settings-page">
    <header className="settings-top">
      <Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link>
      <Link className="settings-home" href="/">Home feed ↗</Link>
    </header>
    <section className="settings-content">
      <div className="settings-heading"><span className="settings-eyebrow">YOUR ACCOUNT</span><h1>Settings</h1><p>Manage your profile and account access.</p></div>
      {notice && <p className="settings-notice" role="status">{notice}</p>}
      <section className="settings-section">
        <div className="settings-section-heading"><span className="settings-icon">◉</span><div><h2>Account</h2><p>Your signed-in account details</p></div></div>
        <div className="settings-row"><div><strong>Email address</strong><small>{email || "No email available"}</small></div><span className="settings-status">Signed in</span></div>
        <Link className="settings-row settings-row-link" href="/profile/setup"><span><strong>Personal profile</strong><small>Change your display name, username, photo and bio</small></span><b>↗</b></Link>
      </section>
      <section className="settings-section">
        <div className="settings-section-heading"><span className="settings-icon">⌑</span><div><h2>Privacy & information</h2><p>Read how the preview handles your information</p></div></div>
        <Link className="settings-row settings-row-link" href="/privacy"><span><strong>Privacy notice</strong><small>Information use, messages, storage and your choices</small></span><b>↗</b></Link>
        <Link className="settings-row settings-row-link" href="/terms"><span><strong>Terms of service</strong><small>Review the current preview terms</small></span><b>↗</b></Link>
      </section>
      <section className="settings-section settings-security">
        <div className="settings-section-heading"><span className="settings-icon">↪</span><div><h2>Session</h2><p>End your current FutureNet session on this device</p></div></div>
        <div className="settings-row"><div><strong>Sign out</strong><small>You can sign in again at any time.</small></div><button type="button" onClick={() => void signOut()} disabled={busy}>{busy ? "Signing out…" : "Sign out"}</button></div>
      </section>
      <p className="settings-footnote">FutureNet Social · Some controls, including notification preferences and account deletion, are not available in this preview yet.</p>
    </section>
  </main>;
}
