"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ProfileSetupPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const avatarPreviewRef = useRef("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => () => {
    if (avatarPreviewRef.current) URL.revokeObjectURL(avatarPreviewRef.current);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!isSupabaseConfigured()) {
        if (active) { setError("Account service abhi connected nahi hai."); setLoading(false); }
        return;
      }
      try {
        const supabase = createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) { router.replace("/login"); return; }
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("username, display_name, bio, avatar_url, website_url")
          .eq("id", user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (active) {
          setUserId(user.id);
          setDisplayName(data?.display_name ?? "");
          setUsername(data?.username ?? "");
          setBio(data?.bio ?? "");
          setAvatarUrl(data?.avatar_url ?? null);
          setWebsiteUrl(data?.website_url ?? "");
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Profile load nahi ho saka.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, [router]);

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setError("Sirf JPG, PNG ya WebP image upload kar sakte ho.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setError("Profile photo 2 MB se chhoti honi chahiye.");
      event.target.value = "";
      return;
    }
    setError("");
    if (avatarPreviewRef.current) URL.revokeObjectURL(avatarPreviewRef.current);
    const preview = URL.createObjectURL(file);
    avatarPreviewRef.current = preview;
    setAvatarPreview(preview);
    setAvatarFile(file);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedName = displayName.trim();
    const normalizedBio = bio.trim();
    const normalizedWebsite = websiteUrl.trim();

    if (!/^[a-z0-9_]{3,24}$/.test(normalizedUsername)) {
      setError("Username 3–24 characters ka ho. Sirf a-z, 0-9 aur underscore use karo."); return;
    }
    if (normalizedName.length < 1 || normalizedName.length > 50) {
      setError("Display name 1–50 characters ka hona chahiye."); return;
    }
    if (normalizedBio.length > 160) { setError("Bio 160 characters se chhota rakho."); return; }
    if (normalizedWebsite) {
      try {
        const parsed = new URL(normalizedWebsite);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Invalid protocol");
      } catch { setError("Website ka valid URL daalo, jaise https://example.com"); return; }
    }
    if (!userId) { setError("User session nahi mili. Dobara sign in karo."); return; }

    setSaving(true);
    const supabase = createClient();
    let uploadedPath = "";
    try {
      let nextAvatarUrl = avatarUrl;
      if (avatarFile) {
        const extension = avatarFile.type === "image/png" ? "png" : avatarFile.type === "image/webp" ? "webp" : "jpg";
        uploadedPath = `${userId}/${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("avatars").upload(uploadedPath, avatarFile, {
          cacheControl: "3600", contentType: avatarFile.type, upsert: false,
        });
        if (uploadError) throw uploadError;
        nextAvatarUrl = supabase.storage.from("avatars").getPublicUrl(uploadedPath).data.publicUrl;
      }
      const { data: updatedProfile, error: updateError } = await supabase.from("profiles").update({
        username: normalizedUsername,
        display_name: normalizedName,
        bio: normalizedBio,
        website_url: normalizedWebsite || null,
        avatar_url: nextAvatarUrl,
        updated_at: new Date().toISOString(),
      }).eq("id", userId).select("id").maybeSingle();
      if (updateError) throw updateError;
      if (!updatedProfile) {
        throw new Error("Profile record nahi mila. Page refresh karke dobara try karo.");
      }

      if (uploadedPath && avatarUrl) {
        const oldPath = avatarUrl.split("/avatars/")[1]?.split("?")[0];
        if (oldPath?.startsWith(`${userId}/`)) {
          await supabase.storage.from("avatars").remove([oldPath]);
        }
      }
      setAvatarUrl(nextAvatarUrl);
      setAvatarFile(null);
      setMessage("Profile save ho gaya.");
      router.replace(`/u/${normalizedUsername}`);
    } catch (caught) {
      if (uploadedPath) await supabase.storage.from("avatars").remove([uploadedPath]);
      const detail = caught instanceof Error ? caught.message : "";
      if (detail.toLowerCase().includes("profiles_username_lower_unique") || detail.toLowerCase().includes("duplicate key")) {
        setError("Ye username pehle se liya ja chuka hai. Koi doosra try karo.");
      } else {
        setError(detail || "Profile save nahi ho saka. Dobara try karo.");
      }
    } finally { setSaving(false); }
  }

  const shownAvatar = avatarPreview || avatarUrl;
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "FN";

  return (
    <main className="profile-setup-page">
      <section className="profile-setup-card">
        <Link className="brand auth-brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link>
        <span className="auth-kicker">YOUR IDENTITY</span>
        <h1>Edit your profile.</h1>
        <p className="auth-intro">Apni profile ko update karo. Changes public profile par dikhengi.</p>
        {loading ? <p className="profile-loading">Profile load ho raha hai…</p> : (
          <form className="auth-form" onSubmit={saveProfile}>
            <div className="profile-photo-picker">
              <div className="profile-photo-preview" style={shownAvatar ? { backgroundImage: `url("${shownAvatar}")` } : undefined}>{shownAvatar ? null : initials}</div>
              <div className="profile-photo-copy"><strong>Profile photo</strong><span>JPG, PNG or WebP · max 2 MB</span><label className="profile-photo-button" htmlFor="profile-avatar">Choose photo</label><input id="profile-avatar" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} /></div>
            </div>
            <label htmlFor="profile-display-name">Display name</label>
            <input id="profile-display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} required placeholder="Your name" />
            <label htmlFor="profile-username">Username</label>
            <div className="username-input-wrap"><span>@</span><input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24))} minLength={3} maxLength={24} required placeholder="yourname" /></div>
            <p className="profile-hint">3–24 characters · letters, numbers, underscore</p>
            <label htmlFor="profile-bio">Bio <span className="profile-counter">{bio.length}/160</span></label>
            <textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value.slice(0, 160))} rows={3} maxLength={160} placeholder="A little about you (optional)" />
            <label htmlFor="profile-website">Website <span className="profile-optional">optional</span></label>
            <input id="profile-website" type="url" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} maxLength={200} placeholder="https://example.com" />
            <button className="auth-submit" type="submit" disabled={saving || loading}>{saving ? "Saving profile…" : "Save profile"} <span>↗</span></button>
          </form>
        )}
        {message && <p className="auth-message success" role="status">{message}</p>}
        {error && <p className="auth-message error" role="alert">{error}</p>}
        <p className="auth-back"><Link href={userId && username ? `/u/${username}` : "/"}>← Back to profile</Link></p>
      </section>
    </main>
  );
}
