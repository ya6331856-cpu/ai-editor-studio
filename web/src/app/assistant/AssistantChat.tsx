"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import styles from "./assistant.module.css";

type ChatMessage = {
  role: "user" | "model";
  text: string;
};

type AssistantStatus = {
  configured: boolean;
  model: string;
};

export default function AssistantChat() {
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/assistant", { method: "GET", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Status unavailable");
        return await response.json() as AssistantStatus;
      })
      .then((value) => {
        if (active) setStatus(value);
      })
      .catch(() => {
        if (active) setStatus({ configured: false, model: "Gemini" });
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !status?.configured || sending) return;

    if (!consent) {
      setNotice("Pehle Google Gemini ko message bhejne ki permission do.");
      return;
    }

    const nextMessages: ChatMessage[] = [...messages, { role: "user", text }];
    setMessages(nextMessages);
    setDraft("");
    setNotice("");
    setSending(true);

    try {
      // Keep the rolling context within the server limit and always begin on a user turn.
      // A plain slice(-7) can start with an assistant reply after longer conversations,
      // which the API correctly rejects as an invalid message sequence.
      const recentContext = nextMessages.slice(-7);
      if (recentContext[0]?.role !== "user") recentContext.shift();

      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consent: true,
          messages: recentContext,
        }),
      });

      const payload = await response.json() as { reply?: string; error?: string };
      if (!response.ok || !payload.reply) {
        throw new Error(payload.error || "AI response abhi nahi mil saka.");
      }

      setMessages(current => [...current, { role: "model", text: payload.reply! }]);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Network issue. Dobara try karo.";
      setNotice(message);
    } finally {
      setSending(false);
    }
  }

  const canSend = Boolean(status?.configured && consent && draft.trim() && !sending);

  return (
    <section className={styles.chatSection} aria-labelledby="assistant-chat-title">
      <div className={styles.chatHeading}>
        <div>
          <span className={styles.eyebrow}>PRIVATE SESSION · NOT SAVED</span>
          <h2 id="assistant-chat-title">Talk to your AI companion</h2>
          <p>Messages stay in this browser session and are not saved to FutureNet.</p>
        </div>
        <span className={status?.configured ? styles.liveBadge : styles.offlineBadge}>
          <i /> {status === null ? "Checking…" : status.configured ? "Connected" : "Not connected"}
        </span>
      </div>

      <div className={styles.chatWindow} ref={listRef} aria-live="polite">
        {messages.length === 0 ? (
          <div className={styles.chatWelcome}>
            <span aria-hidden="true">✦</span>
            <strong>What are you working on?</strong>
            <p>Ask for ideas, writing help, explanations, or a practical next step.</p>
          </div>
        ) : messages.map((message, index) => (
          <div className={message.role === "user" ? styles.userMessage : styles.aiMessage} key={index}>
            <span>{message.role === "user" ? "YOU" : "FUTURENET AI"}</span>
            <p>{message.text}</p>
          </div>
        ))}
        {sending && (
          <div className={styles.aiMessage}>
            <span>FUTURENET AI</span>
            <p className={styles.thinking}>Thinking…</p>
          </div>
        )}
      </div>

      {!status?.configured && (
        <div className={styles.chatUnavailable} role="status">
          Gemini API key is not configured on the server yet. Chat will unlock after the secret is added to Vercel.
        </div>
      )}

      <form className={styles.chatForm} onSubmit={sendMessage}>
        <label className={styles.consentRow}>
          <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
          <span>
            I agree to send my message and recent chat context to Google Gemini for a reply.
            On Google&apos;s free tier, submitted content may be used to improve Google products.
            I will not share passwords, OTPs, payment details, or private information.
          </span>
        </label>
        <div className={styles.chatInputRow}>
          <label className={styles.srOnly} htmlFor="assistant-message">Message your AI companion</label>
          <textarea
            id="assistant-message"
            value={draft}
            onChange={event => setDraft(event.target.value.slice(0, 1500))}
            maxLength={1500}
            rows={2}
            placeholder={status?.configured ? "Write your message…" : "Gemini connection is not set up yet"}
            disabled={!status?.configured || sending}
          />
          <button type="submit" disabled={!canSend}>
            {sending ? "Sending…" : "Send ↗"}
          </button>
        </div>
        <div className={styles.chatFormFooter}>
          <span>{draft.length}/1500 characters · Last 7 messages maximum</span>
          {messages.length > 0 && (
            <button type="button" onClick={() => { setMessages([]); setNotice(""); }}>
              Clear session
            </button>
          )}
        </div>
      </form>

      {notice && <p className={styles.chatNotice} role="alert">{notice}</p>}
      <div className={styles.chatPrivacy}>
        <p>
          Model: <strong>{status?.model ?? "Checking…"}</strong>. FutureNet does not store this chat.
          The Gemini free tier has quota limits and may use submitted content to improve Google products.
          Paid-tier requests may incur charges on the Google project connected to this key.
        </p>
        {status?.model === "gemini-3.5-flash-lite" && (
          <p>Current Standard paid rate: $0.30 per 1M input tokens and $2.50 per 1M output tokens.</p>
        )}
        <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">Check current Google AI pricing ↗</a>
      </div>
    </section>
  );
}
