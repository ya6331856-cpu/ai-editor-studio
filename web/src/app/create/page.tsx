"use client";
/* eslint-disable @next/next/no-img-element -- local blob URL preview is not a remote image. */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const MAX_CONTENT = 2000;
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function CreatePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [draft, setDraft] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState("");
  const previewRef = useRef("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      if (!isSupabaseConfigured()) {
        setNotice("Account service abhi configure nahi hai.");
        setLoading(false);
        return;
      }

      const { data: { user } } = await createClient().auth.getUser();
      if (!active) return;

      if (!user) {
        setNotice("Post publish karne ke liye sign in zaroori hai.");
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setLoading(false);
    }

    void init();
    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setNotice("Sirf JPG, PNG, WebP ya GIF photo upload kar sakte ho.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setNotice("Photo 10 MB se chhoti honi chahiye.");
      event.target.value = "";
      return;
    }

    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const preview = URL.createObjectURL(file);
    previewRef.current = preview;
    setPhotoPreview(preview);
    setPhoto(file);
    setNotice("");
  }

  function removePhoto() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = "";
    setPhotoPreview("");
    setPhoto(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  async function publish() {
    const content = draft.trim();
    if (!content) {
      setNotice("Photo ya post share karne ke liye ek caption likho.");
      return;
    }
    if (!userId || !isSupabaseConfigured()) return;

    setPublishing(true);
    setNotice("");
    const supabase = createClient();
    let uploadedPath: string | null = null;

    try {
      if (photo) {
        const extension = photo.type === "image/jpeg"
          ? "jpg"
          : photo.type === "image/png"
            ? "png"
            : photo.type === "image/webp"
              ? "webp"
              : "gif";
        uploadedPath = userId + "/" + crypto.randomUUID() + "." + extension;

        const { error: uploadError } = await supabase.storage
          .from("post-media")
          .upload(uploadedPath, photo, {
            cacheControl: "3600",
            contentType: photo.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const postPayload = {
        user_id: userId,
        content,
        media_path: uploadedPath,
        media_mime_type: photo?.type ?? null,
      };
      const { error: postError } = await supabase.from("posts").insert(postPayload);

      if (postError) throw postError;

      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = "";
      setPhotoPreview("");
      setPhoto(null);
      setDraft("");
      if (photoInputRef.current) photoInputRef.current.value = "";
      router.push("/");
    } catch (caught) {
      if (uploadedPath) {
        await supabase.storage.from("post-media").remove([uploadedPath]);
      }
      const detail = caught instanceof Error ? caught.message : "";
      setNotice(detail.toLowerCase().includes("row-level security")
        ? "Photo upload permission verify nahi ho saki. Sign in karke dobara try karo."
        : "Post publish nahi hui. Internet check karke dobara try karo.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <main className="create-page">
      <header className="create-top">
        <Link className="brand" href="/">
          <span className="brand-mark">F</span>
          <span>FutureNet <b>Social</b></span>
        </Link>
        <nav className="route-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/explore">Explore</Link>
          <Link href="/create">Create</Link>
          <Link href="/messages">Messages</Link>
          <Link href="/profile">Profile</Link>
        </nav>
      </header>

      <section className="create-wrap">
        <span className="create-kicker">CREATE ON FUTURENET</span>
        <h1>Your voice.<br />Your next idea.</h1>
        <p className="create-intro">Share a thought, a question, or a photo. Make it yours.</p>

        <section className="create-composer">
          <div className="create-composer-head">
            <span>NEW POST</span>
            <span>PUBLIC POST</span>
          </div>
          <label className="sr-only" htmlFor="new-post-content">Write your caption</label>
          <textarea
            id="new-post-content"
            value={draft}
            onChange={event => setDraft(event.target.value.slice(0, MAX_CONTENT))}
            maxLength={MAX_CONTENT}
            placeholder="Write a caption or share what is on your mind…"
            disabled={!userId || loading}
          />

          {photoPreview && (
            <div className="create-media-preview">
              <img src={photoPreview} alt="Selected photo preview" />
              <div className="create-media-preview-footer">
                <span>{photo?.name} · {photo ? (photo.size / (1024 * 1024)).toFixed(2) + " MB" : ""}</span>
                <button type="button" onClick={removePhoto} disabled={publishing}>Remove photo</button>
              </div>
            </div>
          )}

          <div className="create-media-tools">
            <label className="create-media-choose" htmlFor="post-photo">
              <span aria-hidden="true">▧</span> Add photo
            </label>
            <input
              ref={photoInputRef}
              id="post-photo"
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={choosePhoto}
              disabled={!userId || loading || publishing}
            />
            <span className="create-media-limit">JPG · PNG · WebP · GIF · Max 10 MB</span>
          </div>

          <div className="create-composer-bottom">
            <span>{draft.length}/{MAX_CONTENT} characters</span>
            <button
              type="button"
              onClick={() => void publish()}
              disabled={loading || publishing || !userId || !draft.trim()}
            >
              {publishing ? "Publishing…" : "Publish post ↗"}
            </button>
          </div>
        </section>

        {loading && <p className="create-notice">Checking your account…</p>}
        {notice && (
          <div className="create-notice" role="status">
            {notice}
            {!userId && !loading && <Link href="/login">Sign in ↗</Link>}
          </div>
        )}

        <div className="create-guidelines">
          <strong>Before you share</strong>
          <p>Keep it respectful. Don’t post private information or content you don’t have permission to share.</p>
          <span>Photo posts are supported. Video publishing will be added after streaming setup.</span>
        </div>
      </section>
    </main>
  );
}
