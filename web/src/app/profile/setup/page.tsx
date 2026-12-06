"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function ProfileSetupPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!isSupabaseConfigured()) {
        if (active) {
          setError("Account service abhi connected nahi hai.");
          setLoading(false);
        }
        return;
      }

      try {
        const supabase = createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          router.replace("/login");
          return;
        }

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("username, display_name, bio")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;
        if (active) {
          setUserId(user.id);
          setDisplayName(data?.display_name ?? "");
          setUsername(data?.username ?? "");
          setBio(data?.bio ?? "");
        }
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Profile load nahi ho saka.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => { active = false; };
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedName = displayName.trim();
    const normalizedBio = bio.trim();

    if (!/^[a-z0-9_]{3,24}$/.test(normalizedUsername)) {
      setError("Username 3–24 characters ka ho. Sirf a-z, 0-9 aur underscore use karo.");
      return;
    }
    if (normalizedName.length < 1 || normalizedName.length > 50) {
      setError("Display name 1–50 characters ka hona chahiye.");
      return;
    }
    if (normalizedBio.length > 160) {
      setError("Bio 160 characters se chhota rakho.");
      return;
    }
    if (!userId) {
      setError("User session nahi mili. Dobara sign in karo.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          username: normalizedUsername,
          display_name: normalizedName,
          bio: normalizedBio,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (updateError) throw updateError;
      setMessage("Profile save ho gaya. FutureNet mein welcome!");
      router.replace("/");
    } catch (caught) {
      const detail = caught instanceof Error ? caught.message : "";
      if (detail.toLowerCase().includes("profiles_username_lower_unique") || detail.toLowerCase().includes("duplicate key")) {
        setError("Ye username pehle se liya ja chuka hai. Koi doosra try karo.");
      } else {
        setError(detail || "Profile save nahi ho saka. Dobara try karo.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="profile-setup-page">
      <section className="profile-setup-card">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <span className="auth-kicker">ONE LAST STEP</span>
        <h1>Set up your profile.</h1>
        <p className="auth-intro">Apni pehchaan banao. Ye details baad mein bhi edit kar sakte ho.</p>

        {loading ? (
          <p className="profile-loading">Profile load ho raha hai…</p>
        ) : (
          <form className="auth-form" onSubmit={saveProfile}>
            <label htmlFor="profile-display-name">Display name</label>
            <input id="profile-display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} required placeholder="Your name" />
            <label htmlFor="profile-username">Username</label>
            <div className="username-input-wrap"><span>@</span><input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24))} minLength={3} maxLength={24} required placeholder="yourname" /></div>
            <p className="profile-hint">3–24 characters · letters, numbers, underscore</p>
            <label htmlFor="profile-bio">Bio <span className="profile-counter">{bio.length}/160</span></label>
            <textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value.slice(0, 160))} rows={3} maxLength={160} placeholder="A little about you (optional)" />
            <button className="auth-submit" type="submit" disabled={saving || loading}>
              {saving ? "Saving profile…" : "Save and continue"} <span>↗</span>
            </button>
          </form>
        )}

        {message && <p className="auth-message success" role="status">{message}</p>}
        {error && <p className="auth-message error" role="alert">{error}</p>}
        <p className="auth-back"><Link href="/">← Back to preview</Link></p>
      </section>
    </main>
  );
}
