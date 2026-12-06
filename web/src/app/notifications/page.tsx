"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type NoticeRow = {
  id: string;
  actor_id: string | null;
  type: "follow" | "message" | "like" | "comment";
  entity_id: string | null;
  created_at: string;
  read_at: string | null;
};
type Actor = { id: string; username: string | null; display_name: string; avatar_url: string | null };

export default function NotificationsPage() {
  const configured = isSupabaseConfigured();
  const supabase = useMemo(() => configured ? createClient() : null, [configured]);
  const [userId, setUserId] = useState("");
  const [items, setItems] = useState<NoticeRow[]>([]);
  const [actors, setActors] = useState<Record<string, Actor>>({});
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (uid: string) => {
    if (!supabase) return;
    const { data, error } = await supabase.from("notifications")
      .select("id,actor_id,type,entity_id,created_at,read_at")
      .eq("recipient_id", uid).order("created_at", { ascending: false }).limit(100);
    if (error) { setNotice("Notifications load nahi ho paayi. Dobara try karo."); setLoading(false); return; }
    const rows = (data ?? []) as NoticeRow[];
    setItems(rows);
    const actorIds = [...new Set(rows.map(row => row.actor_id).filter((id): id is string => Boolean(id)))];
    if (actorIds.length) {
      const { data: people } = await supabase.from("profiles")
        .select("id,username,display_name,avatar_url").in("id", actorIds);
      setActors(Object.fromEntries((people ?? []).map(person => [person.id, person as Actor])));
    } else setActors({});
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!supabase) { setNotice("Notifications service connected nahi hai."); setLoading(false); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setLoading(false); return; }
      setUserId(user.id);
      await load(user.id);
    }
    void init();
    return () => { active = false; };
  }, [supabase, load]);

  useEffect(() => {
    if (!supabase || !userId) return;
    const channel = supabase.channel("notifications:" + userId, { config: { private: true } })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "recipient_id=eq." + userId },
        () => { void load(userId); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [supabase, userId, load]);

  async function markRead(id: string) {
    if (!supabase || !userId) return;
    const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() })
      .eq("id", id).eq("recipient_id", userId).is("read_at", null);
    if (error) { setNotice("Notification read mark nahi hui."); return; }
    setItems(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  if (!userId && !loading) return <main className="notifications-page">
    <header><Link href="/" className="brand">FutureNet <b>Social</b></Link><Link href="/login">Sign in</Link></header>
    <section className="notifications-empty"><h1>Your notifications</h1><p>Notifications dekhne ke liye sign in karo.</p><Link href="/login">Sign in ↗</Link></section>
  </main>;

  return <main className="notifications-page">
    <header><Link href="/" className="brand">FutureNet <b>Social</b></Link><Link href="/">Home feed</Link></header>
    <section className="notifications-content">
      <div className="notifications-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h1>Notifications</h1></div><span>{items.filter(item => !item.read_at).length} unread</span></div>
      {notice && <p role="status" className="notifications-notice">{notice}</p>}
      {loading ? <p className="notifications-muted">Loading notifications…</p> : items.length === 0 ? <div className="notifications-empty"><h2>You're all caught up.</h2><p>New follows and private message alerts will appear here.</p></div> :
        <div className="notifications-list">{items.map(item => {
          const actor = item.actor_id ? actors[item.actor_id] : null;
          const href = item.type === "message" ? "/messages" : item.type === "follow" ? (actor?.username ? "/u/" + actor.username : "/profile") : "/";
          const description = item.type === "follow" ? "started following you." : item.type === "message" ? "sent you a private message." : item.type === "like" ? "liked your post." : "commented on your post.";
          return <article key={item.id} className={item.read_at ? "notification-item" : "notification-item unread"}>
            <Link href={href} onClick={() => { if (!item.read_at) void markRead(item.id); }} className="notification-main">
              <span className="notification-avatar">{actor?.display_name?.slice(0, 1).toUpperCase() ?? "F"}</span>
              <span className="notification-copy"><strong>{actor?.display_name ?? "A FutureNet member"}</strong> {description}<small>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</small></span>
              {!item.read_at && <span className="notification-dot" aria-label="Unread"/>}
            </Link>
            {!item.read_at && <button type="button" onClick={() => void markRead(item.id)}>Mark read</button>}
          </article>;
        })}</div>}
      <button className="notifications-refresh" type="button" onClick={() => void load(userId)}>Refresh</button>
    </section>
  </main>;
}
