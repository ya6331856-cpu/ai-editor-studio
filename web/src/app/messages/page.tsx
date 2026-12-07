"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Person = { id: string; username: string | null; display_name: string; avatar_url: string | null };
type ParticipantRow = { conversation_id: string; user_id: string; last_read_at: string | null; role: "admin" | "member"; profiles: Person | null };
type Message = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string; edited_at: string | null; message_type: "text" | "voice" | "image" | "file"; media_path: string | null; media_mime_type: string | null; duration_ms: number | null };
type Conversation = { id: string; updated_at: string; kind: "direct" | "group"; person: Person; memberCount: number; isAdmin: boolean; lastMessage: Message | null; otherReadAt: string | null };
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? "").join("") || "FN";
const time = (value: string) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(value));

export default function MessagesPage() {
  const [userId, setUserId] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [otherOnline, setOtherOnline] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState<Person[]>([]);
  const [managingGroup, setManagingGroup] = useState(false);
  const [showGroupMembers, setShowGroupMembers] = useState(false);
  const [groupPeople, setGroupPeople] = useState<ParticipantRow[]>([]);
  const [loadingGroupPeople, setLoadingGroupPeople] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const attachmentInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStartedRef = useRef(0);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const realtimeChannelRef = useRef<RealtimeChannel | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingActiveRef = useRef(false);
  const configured = isSupabaseConfigured();
  const supabase = useMemo(() => configured ? createClient() : null, [configured]);
  const selected = conversations.find(item => item.id === selectedId) ?? null;
  const visibleMessages = messages.filter(message => message.conversation_id === selectedId);
  const isBlocked = selected?.kind === "direct" && blocked;

  useEffect(() => () => {
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.onstop = null;
      if (mediaRecorderRef.current.state === "recording") mediaRecorderRef.current.stop();
    }
    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (!realtimeChannelRef.current || typingActiveRef.current === isTyping) return;
    typingActiveRef.current = isTyping;
    void realtimeChannelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: { user_id: userId, is_typing: isTyping },
    });
  }, [userId]);

  function handleDraftChange(value: string) {
    setDraft(value.slice(0, 4000));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (!value.trim()) {
      sendTyping(false);
      return;
    }
    sendTyping(true);
    typingTimerRef.current = setTimeout(() => sendTyping(false), 1400);
  }

  function stopTyping() {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    sendTyping(false);
  }

  const loadConversations = useCallback(async (uid: string) => {
    if (!supabase) return;
    const { data: ownRows, error: ownError } = await supabase.from("conversation_participants")
      .select("conversation_id,last_read_at").eq("user_id", uid);
    if (ownError) { setNotice("Chats load nahi ho sake. Database permissions check karo."); return; }
    const ids = (ownRows ?? []).map(row => row.conversation_id);
    if (!ids.length) { setConversations([]); setLoading(false); return; }
    const [
      { data: conversationRows, error: conversationError },
      { data: participantRows, error: participantError },
      { data: messageRows, error: messageError },
    ] = await Promise.all([
      supabase.from("conversations").select("id,updated_at,kind,name").in("id", ids),
      supabase.from("conversation_participants")
        .select("conversation_id,user_id,last_read_at,role,profiles!conversation_participants_user_id_fkey(id,username,display_name,avatar_url)")
        .in("conversation_id", ids),
      supabase.from("messages").select("id,conversation_id,sender_id,body,created_at,edited_at,message_type,media_path,media_mime_type,duration_ms")
        .in("conversation_id", ids).order("created_at", { ascending: false }).limit(250)
    ]);
    if (conversationError || participantError || messageError) {
      setNotice("Chats ki details load nahi ho paayi. Connection ya database permissions check karo.");
      setLoading(false);
      return;
    }
    const latest = new Map<string, Message>();
    for (const message of (messageRows ?? []) as Message[]) if (!latest.has(message.conversation_id)) latest.set(message.conversation_id, message);
    const built: Conversation[] = [];
    for (const conversation of conversationRows ?? []) {
      const members = ((participantRows ?? []) as unknown as ParticipantRow[]).filter(row => row.conversation_id === conversation.id);
      const ownMember = members.find(row => row.user_id === uid);
      if (!ownMember) continue;
      if (conversation.kind === "group") {
        const names = members.filter(row => row.user_id !== uid).map(row => row.profiles?.display_name).filter(Boolean);
        built.push({ id: conversation.id, updated_at: conversation.updated_at, kind: "group",
          person: { id: "", username: null, display_name: conversation.name || names.join(", ") || "Group chat", avatar_url: null },
          memberCount: members.length, isAdmin: ownMember.role === "admin", lastMessage: latest.get(conversation.id) ?? null,
          otherReadAt: null });
      } else {
        const other = members.find(row => row.user_id !== uid && row.profiles);
        if (!other?.profiles) continue;
        built.push({ id: conversation.id, updated_at: conversation.updated_at, kind: "direct", person: other.profiles,
          memberCount: 2, isAdmin: false, lastMessage: latest.get(conversation.id) ?? null, otherReadAt: other.last_read_at });
      }
    }
    built.sort((a, b) => new Date(b.lastMessage?.created_at ?? b.updated_at).getTime() - new Date(a.lastMessage?.created_at ?? a.updated_at).getTime());
    setConversations(built);
    const requestedConversation = new URLSearchParams(window.location.search).get("conversation");
    setSelectedId(current => current || (requestedConversation && built.some(item => item.id === requestedConversation) ? requestedConversation : built[0]?.id || ""));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!supabase) { setNotice("Messaging service abhi connected nahi hai."); setLoading(false); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setLoading(false); setNotice("Private messages dekhne ke liye sign in karo."); return; }
      setUserId(user.id);
      await loadConversations(user.id);
    }
    void init();
    return () => { active = false; };
  }, [supabase, loadConversations]);

  useEffect(() => {
    if (!supabase || !userId || !selectedId) return;
    const client = supabase;
    let active = true;
    async function loadMessages() {
      setMessagesLoading(true);
      const { data, error } = await client.from("messages")
        .select("id,conversation_id,sender_id,body,created_at,edited_at,message_type,media_path,media_mime_type,duration_ms")
        .eq("conversation_id", selectedId).order("created_at", { ascending: true }).limit(300);
      if (!active) return;
      if (error) setNotice("Messages load nahi ho sake.");
      else setMessages((data ?? []) as Message[]);
      setMessagesLoading(false);
      await client.from("conversation_participants").update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", selectedId).eq("user_id", userId);
    }
    void loadMessages();
    typingActiveRef.current = false;
    const channel = supabase.channel("dm:" + selectedId, {
      config: { private: true, presence: { key: userId } },
    })
      .on("presence", { event: "sync" }, () => {
        const presences = Object.values(channel.presenceState()).flat() as Array<{ user_id?: string }>;
        setOtherOnline(presences.some(presence => presence.user_id === selected?.person.id));
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const event = payload as { user_id?: string; is_typing?: boolean };
        if (event.user_id !== userId) setOtherTyping(Boolean(event.is_typing));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "conversation_id=eq." + selectedId },
        payload => {
          const incoming = payload.new as Message;
          if (active) setMessages(current => current.some(item => item.id === incoming.id) ? current : [...current, incoming]);
          if (incoming.sender_id !== userId) {
            void supabase.from("conversation_participants")
              .update({ last_read_at: new Date().toISOString() }).eq("conversation_id", selectedId).eq("user_id", userId);
            void loadConversations(userId);
          }
        })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_participants", filter: "conversation_id=eq." + selectedId },
        () => { if (active) void loadConversations(userId); })
      .subscribe(async status => {
        if (status === "SUBSCRIBED") {
          setOtherOnline(false);
          setOtherTyping(false);
          realtimeChannelRef.current = channel;
          await channel.track({ user_id: userId, online_at: new Date().toISOString() });
        }
      });
    return () => {
      active = false;
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingActiveRef.current = false;
      realtimeChannelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [supabase, selectedId, userId, loadConversations, selected?.person.id]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const voiceMessages = messages.filter(message => message.conversation_id === selectedId && message.message_type === "voice" && message.media_path);
    if (!voiceMessages.length) return;
    void Promise.all(voiceMessages.map(async message => {
      const { data } = await supabase.storage.from("voice-notes").createSignedUrl(message.media_path!, 3600);
      return data?.signedUrl ? [message.id, data.signedUrl] as const : null;
    })).then(items => {
      if (active) setAudioUrls(Object.fromEntries(items.filter((item): item is readonly [string, string] => item !== null)));
    });
    return () => { active = false; };
  }, [supabase, messages, selectedId]);

  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;
    const safe = search.trim().replace(/[^a-zA-Z0-9_ .-]/g, "").slice(0, 40);
    if (safe.length < 2) return;
    void supabase.from("profiles").select("id,username,display_name,avatar_url")
      .neq("id", userId).or("username.ilike.%"+safe+"%,display_name.ilike.%"+safe+"%").limit(8)
      .then(({ data, error }) => { if (active) setResults(error ? [] : (data ?? []) as Person[]); });
    return () => { active = false; };
  }, [supabase, userId, search]);

  async function startConversation(person: Person) {
    if (managingGroup && selected?.kind === "group" && selected.isAdmin && supabase) {
      const { data: currentMembers, error: membersError } = await supabase.from("conversation_participants")
        .select("user_id").eq("conversation_id", selected.id);
      if (membersError) { setNotice("Group members verify nahi ho sake."); return; }
      if ((currentMembers ?? []).some(member => member.user_id === person.id)) {
        setNotice("Ye member pehle se group mein hai."); return;
      }
      const { error } = await supabase.from("conversation_participants")
        .insert({ conversation_id: selected.id, user_id: person.id, role: "member" });
      if (error) { setNotice("Member add nahi ho saka. Admin permission check karo."); return; }
      setNotice(person.display_name + " group mein add ho gaye.");
      setSearch(""); setResults([]); setManagingGroup(false);
      await loadConversations(userId);
      return;
    }
    if (creatingGroup) {
      setGroupMembers(current => current.some(item => item.id === person.id) ? current.filter(item => item.id !== person.id) : [...current, person]);
      return;
    }
    if (!supabase || !userId) { setNotice("Sign in karke private chat shuru karo."); return; }
    setNotice("");
    const directKey = [userId, person.id].sort().join(":");
    let conversationId = "";
    const { data: created, error: createError } = await supabase.from("conversations")
      .insert({ direct_key: directKey, created_by: userId }).select("id").single();
    if (created?.id) conversationId = created.id;
    else if (createError?.code === "23505") {
      const { data: existing } = await supabase.from("conversations").select("id").eq("direct_key", directKey).maybeSingle();
      conversationId = existing?.id ?? "";
    } else { setNotice("Chat create nahi hui. Dobara try karo."); return; }
    if (!conversationId) { setNotice("Conversation open nahi ho saki."); return; }
    const { data: existingMembers, error: membersError } = await supabase.from("conversation_participants")
      .select("user_id").eq("conversation_id", conversationId);
    if (membersError) { setNotice("Chat members verify nahi ho sake."); return; }
    const memberIds = new Set((existingMembers ?? []).map(row => row.user_id));
    if (!memberIds.has(userId)) {
      const { error } = await supabase.from("conversation_participants")
        .insert({ conversation_id: conversationId, user_id: userId });
      if (error) { setNotice("Aapko chat mein add nahi kar sake."); return; }
      memberIds.add(userId);
    }
    if (!memberIds.has(person.id)) {
      const { error } = await supabase.from("conversation_participants")
        .insert({ conversation_id: conversationId, user_id: person.id });
      if (error) { setNotice("Doosre member ko chat mein add nahi kar sake."); return; }
    }
    await loadConversations(userId);
    setSelectedId(conversationId);
    setSearch(""); setResults([]); setCreatingGroup(false); setGroupMembers([]);
  }

  async function createGroupConversation() {
    if (!supabase || !userId || !groupName.trim() || groupMembers.length < 1) {
      setNotice("Group name aur kam se kam ek member select karo."); return;
    }
    setNotice(""); setSending(true);
    const { data: group, error } = await supabase.from("conversations")
      .insert({ kind: "group", direct_key: "group:" + crypto.randomUUID(), name: groupName.trim().slice(0, 60), created_by: userId })
      .select("id").single();
    if (error || !group) { setNotice("Group create nahi hua. Dobara try karo."); setSending(false); return; }
    const participants = [{ conversation_id: group.id, user_id: userId, role: "admin" },
      ...groupMembers.map(person => ({ conversation_id: group.id, user_id: person.id, role: "member" }))];
    const { error: memberError } = await supabase.from("conversation_participants").insert(participants);
    if (memberError) {
      await supabase.from("conversations").delete().eq("id", group.id);
      setNotice("Group members add nahi ho sake. Group create cancel kar diya."); setSending(false); return;
    }
    setGroupName(""); setGroupMembers([]); setCreatingGroup(false); setSearch(""); setResults([]);
    await loadConversations(userId); setSelectedId(group.id); setSending(false);
  }


  // Realtime authorization is cached for an active socket. Re-check group
  // membership so a removed member's client leaves the private channel promptly.
  useEffect(() => {
    if (!supabase || !userId || selected?.kind !== "group" || !selectedId) return;
    const client = supabase;
    let active = true;
    let checking = false;
    let revoked = false;

    async function verifyMembership() {
      if (!active || checking || revoked) return;
      checking = true;
      const { data, error } = await client.from("conversation_participants")
        .select("user_id").eq("conversation_id", selectedId).eq("user_id", userId).maybeSingle();
      checking = false;
      if (!active || error || data) return;

      revoked = true;
      const channel = realtimeChannelRef.current;
      realtimeChannelRef.current = null;
      if (channel) await client.removeChannel(channel);
      setMessages(current => current.filter(message => message.conversation_id !== selectedId));
      setAudioUrls({});
      setAttachmentUrls({});
      setGroupPeople([]);
      setShowGroupMembers(false);
      setSelectedId(current => current === selectedId ? "" : current);
      setNotice("Aapko is group se remove kar diya gaya hai. Ab aap is chat ko access nahi kar sakte.");
      await loadConversations(userId);
    }

    void verifyMembership();
    const interval = window.setInterval(() => { void verifyMembership(); }, 12000);
    document.addEventListener("visibilitychange", verifyMembership);
    window.addEventListener("focus", verifyMembership);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", verifyMembership);
      window.removeEventListener("focus", verifyMembership);
    };
  }, [supabase, userId, selectedId, selected?.kind, loadConversations]);

  useEffect(() => {
    if (!supabase || !userId || selected?.kind !== "direct" || !selected.person.id) return;
    let active = true;
    void supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId)
      .eq("blocked_id", selected.person.id).maybeSingle()
      .then(({ data }) => { if (active) setBlocked(Boolean(data)); });
    return () => { active = false; };
  }, [supabase, userId, selected?.kind, selected?.person.id]);


  async function loadGroupPeople(conversationId: string) {
    if (!supabase) return;
    setLoadingGroupPeople(true);
    const { data, error } = await supabase.from("conversation_participants")
      .select("conversation_id,user_id,last_read_at,role,profiles!conversation_participants_user_id_fkey(id,username,display_name,avatar_url)")
      .eq("conversation_id", conversationId);
    if (error) setNotice("Group members load nahi ho sake.");
    else setGroupPeople((data ?? []) as unknown as ParticipantRow[]);
    setLoadingGroupPeople(false);
  }

  async function toggleGroupMembers() {
    if (!selected || selected.kind !== "group") return;
    if (showGroupMembers) {
      setShowGroupMembers(false);
      return;
    }
    setShowGroupMembers(true);
    await loadGroupPeople(selected.id);
  }

  async function renameGroup() {
    if (!supabase || !selected || selected.kind !== "group" || !selected.isAdmin) return;
    const value = window.prompt("Naya group name likho (1–60 characters):", selected.person.display_name);
    if (value === null) return;
    const name = value.trim().slice(0, 60);
    if (!name) { setNotice("Group name khaali nahi ho sakta."); return; }
    const { error } = await supabase.from("conversations").update({ name }).eq("id", selected.id);
    if (error) { setNotice("Group name update nahi hua. Admin permission check karo."); return; }
    setNotice("Group name update ho gaya.");
    await loadConversations(userId);
  }

  async function transferGroupAdmin(member: ParticipantRow) {
    if (!supabase || !selected || selected.kind !== "group" || !selected.isAdmin || member.role === "admin") return;
    const memberName = member.profiles?.display_name || "this member";
    if (!window.confirm(memberName + " ko group admin banana hai? Iske baad aap Member ban jaayenge.")) return;
    const { error } = await supabase.rpc("transfer_group_admin", {
      p_conversation_id: selected.id,
      p_new_admin_id: member.user_id,
    });
    if (error) {
      setNotice("Admin transfer nahi ho saka. Group permissions check karo.");
      return;
    }
    setNotice("Group admin rights " + memberName + " ko transfer ho gaye.");
    await loadGroupPeople(selected.id);
    await loadConversations(userId);
  }

  async function removeGroupMember(member: ParticipantRow) {
    if (!supabase || !selected || selected.kind !== "group" || !selected.isAdmin || member.user_id === userId) return;
    const memberName = member.profiles?.display_name || "is member";
    if (!window.confirm(memberName + " ko group se remove karna hai?")) return;
    const { error } = await supabase.from("conversation_participants").delete()
      .eq("conversation_id", selected.id).eq("user_id", member.user_id);
    if (error) {
      setNotice(error.code === "23514" ? "Group mein kam se kam ek admin rehna zaroori hai." : "Member remove nahi ho saka.");
      return;
    }
    setNotice(memberName + " ko group se remove kar diya.");
    await loadGroupPeople(selected.id);
    await loadConversations(userId);
  }

  async function leaveGroup() {
    if (!supabase || !selected || selected.kind !== "group") return;
    if (!window.confirm("Is group ko chhodna hai? Aap group ke messages dobara nahi dekh paayenge jab tak admin add na kare.")) return;
    const conversationId = selected.id;
    const { error } = await supabase.from("conversation_participants").delete()
      .eq("conversation_id", conversationId).eq("user_id", userId);
    if (error) {
      setNotice(error.code === "23514" ? "Aap aakhri admin hain. Pehle kisi aur member ko admin banana hoga." : "Group leave nahi ho saka.");
      return;
    }
    setShowGroupMembers(false);
    setGroupPeople([]);
    setSelectedId("");
    setNotice("Aap group se leave kar chuke hain.");
    await loadConversations(userId);
  }

  async function toggleBlock() {
    if (!supabase || !selected?.person.id) return;
    if (!window.confirm(blocked ? "Is member ko unblock karna hai?" : "Is member ko block karna hai?")) return;
    if (blocked) {
      const { error } = await supabase.from("user_blocks").delete().eq("blocker_id", userId).eq("blocked_id", selected.person.id);
      if (error) setNotice("Block remove nahi ho saka."); else setBlocked(false);
    } else {
      const { error } = await supabase.from("user_blocks").insert({ blocker_id: userId, blocked_id: selected.person.id });
      if (error) setNotice("Member block nahi ho saka."); else setBlocked(true);
    }
  }

  async function reportSelected() {
    if (!supabase || !selected || !userId) return;
    const reasons = [
      ["spam", "Spam or unwanted messages"],
      ["harassment", "Harassment or bullying"],
      ["hate", "Hate or hateful conduct"],
      ["violence", "Threats or violent content"],
      ["sexual_content", "Sexual content"],
      ["scam", "Scam or fraud"],
      ["impersonation", "Impersonation"],
      ["other", "Something else"],
    ] as const;
    const reasonChoice = window.prompt(
      "Report reason choose karo:\n" + reasons.map(([value, label], index) => (index + 1) + ". " + label).join("\n") + "\n\n1-" + reasons.length + " mein se number likho:"
    );
    if (reasonChoice === null) return;
    const reasonIndex = Number(reasonChoice.trim()) - 1;
    if (!Number.isInteger(reasonIndex) || reasonIndex < 0 || reasonIndex >= reasons.length) {
      setNotice("Valid report reason select nahi hua.");
      return;
    }
    const details = window.prompt("Extra details (optional, max 2000 characters):") ?? "";
    const { error } = await supabase.from("user_reports").insert({
      reporter_id: userId,
      target_user_id: selected.kind === "direct" ? selected.person.id : null,
      conversation_id: selected.id,
      reason: reasons[reasonIndex][0],
      details: details.slice(0, 2000),
    });
    setNotice(error ? "Report submit nahi hui. Dobara try karo." : "Report submit ho gayi. Thank you.");
  }

  async function reportMessage(message: Message) {
    if (!supabase || !userId || message.sender_id === userId) return;
    const reasons = [
      ["spam", "Spam or unwanted messages"],
      ["harassment", "Harassment or bullying"],
      ["hate", "Hate or hateful conduct"],
      ["violence", "Threats or violent content"],
      ["sexual_content", "Sexual content"],
      ["scam", "Scam or fraud"],
      ["impersonation", "Impersonation"],
      ["other", "Something else"],
    ] as const;
    const choice = window.prompt(
      "Is message ko report karne ka reason choose karo:\\n" +
      reasons.map(([value, label], index) => (index + 1) + ". " + label).join("\\n") +
      "\\n\\n1-" + reasons.length + " mein se number likho:"
    );
    if (choice === null) return;
    const index = Number(choice.trim()) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= reasons.length) {
      setNotice("Valid report reason select nahi hua.");
      return;
    }
    const details = window.prompt("Extra details (optional, max 2000 characters):") ?? "";
    const { error } = await supabase.from("user_reports").insert({
      reporter_id: userId,
      target_user_id: message.sender_id,
      conversation_id: message.conversation_id,
      message_id: message.id,
      reason: reasons[index][0],
      details: details.slice(0, 2000),
    });
    setNotice(error ? "Message report submit nahi hui. Dobara try karo." : "Message report submit ho gayi. Thank you.");
  }

  async function uploadAttachment(file: File) {
    if (!supabase || !userId || !selectedId || isBlocked) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "text/plain"];
    if (!allowed.includes(file.type)) { setNotice("Sirf JPG, PNG, WEBP, GIF, PDF ya TXT files allowed hain."); return; }
    if (file.size > 15 * 1024 * 1024) { setNotice("Attachment 15 MB se chhoti honi chahiye."); return; }
    setUploadingAttachment(true); setNotice("");
    const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "bin";
    const path = selectedId + "/" + userId + "/" + crypto.randomUUID() + "." + extension;
    const { error: uploadError } = await supabase.storage.from("chat-attachments").upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) { setNotice("Attachment upload nahi hui."); setUploadingAttachment(false); return; }
    const messageType = file.type.startsWith("image/") ? "image" : "file";
    const { data, error } = await supabase.from("messages").insert({ conversation_id: selectedId, sender_id: userId, body: "", message_type: messageType, media_path: path, media_mime_type: file.type })
      .select("id,conversation_id,sender_id,body,created_at,edited_at,message_type,media_path,media_mime_type,duration_ms").single();
    if (error) { await supabase.storage.from("chat-attachments").remove([path]); setNotice("Attachment message save nahi hua."); }
    else { setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as Message]); await loadConversations(userId); }
    setUploadingAttachment(false);
  }

  async function uploadVoiceNote(blob: Blob, mimeType: string, durationMs: number) {
    if (!supabase || !userId || !selectedId) return;
    if (!blob.size) { setNotice("Recording empty hai. Dobara try karo."); return; }
    if (blob.size > 10 * 1024 * 1024) { setNotice("Voice note 10 MB se badi hai. Chhoti recording bhejo."); return; }
    setUploadingVoice(true); setNotice("");
    const extension = mimeType.includes("mp4") ? "mp4" : mimeType.includes("ogg") ? "ogg" : mimeType.includes("mpeg") ? "mp3" : "webm";
    const path = selectedId + "/" + userId + "/" + crypto.randomUUID() + "." + extension;
    const { error: uploadError } = await supabase.storage.from("voice-notes").upload(path, blob, { contentType: mimeType, cacheControl: "3600", upsert: false });
    if (uploadError) { setNotice("Voice note upload nahi hui. Bucket permissions check karo."); setUploadingVoice(false); return; }
    const { data, error } = await supabase.from("messages").insert({ conversation_id: selectedId, sender_id: userId, body: "", message_type: "voice", media_path: path, media_mime_type: mimeType, duration_ms: Math.max(1, Math.min(120000, durationMs)) }).select("id,conversation_id,sender_id,body,created_at,edited_at,message_type,media_path,media_mime_type,duration_ms").single();
    if (error) { await supabase.storage.from("voice-notes").remove([path]); setNotice("Voice note save nahi hui. Dobara try karo."); }
    else { setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as Message]); await loadConversations(userId); }
    setUploadingVoice(false);
  }

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const attachmentMessages = messages.filter(message => message.conversation_id === selectedId && (message.message_type === "image" || message.message_type === "file") && message.media_path);
    void Promise.all(attachmentMessages.map(async message => {
      const { data } = await supabase.storage.from("chat-attachments").createSignedUrl(message.media_path!, 3600);
      return data?.signedUrl ? [message.id, data.signedUrl] as const : null;
    })).then(items => { if (active) setAttachmentUrls(Object.fromEntries(items.filter((item): item is readonly [string, string] => item !== null))); });
    return () => { active = false; };
  }, [supabase, messages, selectedId]);

  async function startVoiceRecording() {
    if (!supabase || !userId || !selectedId || recording || uploadingVoice || isBlocked) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setNotice("Is browser mein voice recording supported nahi hai."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
      const chosen = candidates.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = chosen ? new MediaRecorder(stream, { mimeType: chosen }) : new MediaRecorder(stream);
      audioChunksRef.current = []; recordingStartedRef.current = Date.now();
      recorder.ondataavailable = event => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const duration = Date.now() - recordingStartedRef.current;
        const actualMime = (recorder.mimeType || "audio/webm").split(";")[0];
        mediaStreamRef.current?.getTracks().forEach(track => track.stop()); mediaStreamRef.current = null; mediaRecorderRef.current = null; setRecording(false);
        void uploadVoiceNote(blob, actualMime, duration);
      };
      mediaRecorderRef.current = recorder; recorder.start(250); setRecording(true); setNotice("");
      recordingTimerRef.current = setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 120000);
    } catch {
      mediaStreamRef.current?.getTracks().forEach(track => track.stop()); mediaStreamRef.current = null;
      setNotice("Microphone permission nahi mili. Browser settings mein microphone allow karo.");
    }
  }

  function stopVoiceRecording() {
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  }

  async function sendMessage() {
    const body = draft.trim();
    if (!body || !supabase || !userId || !selectedId || isBlocked) return;
    stopTyping();
    setSending(true); setNotice("");
    const { data, error } = await supabase.from("messages")
      .insert({ conversation_id: selectedId, sender_id: userId, body })
      .select("id,conversation_id,sender_id,body,created_at,edited_at,message_type,media_path,media_mime_type,duration_ms").single();
    if (error) setNotice("Message send nahi hua. Connection check karke retry karo.");
    else {
      setDraft("");
      setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as Message]);
      await loadConversations(userId);
      setSelectedId(selectedId);
    }
    setSending(false);
  }

  if (!userId && !loading) return <main className="messages-page"><header className="messages-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><Link className="header-auth-link" href="/login">Sign in</Link></header><section className="messages-empty"><div className="messages-empty-icon">✉</div><h1>Your private space.</h1><p>Private one-to-one aur group conversations FutureNet par yahan milengi.</p><Link className="primary-button" href="/login">Sign in to continue ↗</Link></section></main>;

  return <main className="messages-page">
    <header className="messages-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><span className="messages-label">PRIVATE MESSAGES · GROUPS</span><Link className="header-auth-link" href="/">Home feed</Link></header>
    {notice && <p className="messages-notice" role="status">{notice}</p>}
    <section className="messages-layout">
      <aside className="messages-sidebar">
        <div className="messages-sidebar-head"><div><span className="eyebrow">YOUR INBOX</span><h1>Messages</h1></div><span className="messages-count">{conversations.length}</span></div>
        <div className="messages-group-tools"><button type="button" onClick={() => { setCreatingGroup(value => !value); setManagingGroup(false); setGroupMembers([]); setGroupName(""); setResults([]); setSearch(""); }}>{creatingGroup ? "Cancel group" : "＋ New group"}</button></div>{creatingGroup && <div className="group-create-panel"><input value={groupName} onChange={event => setGroupName(event.target.value.slice(0,60))} placeholder="Group name" aria-label="Group name"/><small>{groupMembers.length} members selected · Search and tap people to add</small><button type="button" disabled={sending || !groupName.trim() || groupMembers.length < 1} onClick={() => void createGroupConversation()}>Create group</button></div>}<label className="messages-search"><span>⌕</span><input value={search} onChange={event => { setResults([]); setSearch(event.target.value); }} placeholder={managingGroup ? "Search people to add to this group" : creatingGroup ? "Search members to add" : "Find someone by name or @username"} aria-label="Find a person"/></label>
        {results.length > 0 && <div className="message-search-results">{results.map(person => { const chosen = groupMembers.some(member => member.id === person.id); return <button key={person.id} disabled={recording || uploadingVoice || uploadingAttachment} onClick={() => void startConversation(person)}><span className="message-avatar" style={person.avatar_url ? { backgroundImage: `url("${person.avatar_url}")` } : undefined}>{person.avatar_url ? null : initials(person.display_name)}</span><span><strong>{person.display_name}</strong><small>@{person.username ?? "member"}</small></span><b>{creatingGroup ? (chosen ? "✓" : "＋") : managingGroup ? "Add" : "＋"}</b></button>; })}</div>}
        <div className="conversation-list">{loading ? <p className="messages-muted">Loading inbox…</p> : conversations.length === 0 ? <p className="messages-muted">Abhi koi chat nahi hai. Search karke kisi member ko message bhejo.</p> : conversations.map(item => <button key={item.id} disabled={recording || uploadingVoice || uploadingAttachment} className={selectedId === item.id ? "conversation-item active" : "conversation-item"} onClick={() => { setSelectedId(item.id); setShowGroupMembers(false); setManagingGroup(false); }}><span className="message-avatar" style={item.person.avatar_url ? { backgroundImage: `url("${item.person.avatar_url}")` } : undefined}>{item.person.avatar_url ? null : initials(item.person.display_name)}</span><span className="conversation-copy"><strong>{item.kind === "group" ? "◉ " : ""}{item.person.display_name}</strong><small>{item.lastMessage ? (item.lastMessage.message_type === "voice" ? "🎤 Voice note" : item.lastMessage.message_type === "image" ? "▧ Photo" : item.lastMessage.message_type === "file" ? "▤ Attachment" : item.lastMessage.body) : item.kind === "group" ? item.memberCount + " members" : "Start your conversation"}</small></span><span className="conversation-time">{item.lastMessage ? time(item.lastMessage.created_at) : ""}</span></button>)}</div>
        <Link className="messages-back-link" href="/">← Back to feed</Link>
      </aside>
      <section className="chat-panel">
        {selected ? <><header className="chat-header"><button type="button" className="mobile-inbox-back" onClick={() => setSelectedId("")} aria-label="Back to inbox">←</button><span className="message-avatar large" style={selected.person.avatar_url ? { backgroundImage: `url("${selected.person.avatar_url}")` } : undefined}>{selected.person.avatar_url ? null : initials(selected.person.display_name)}</span><div><strong>{selected.person.display_name}</strong><small>{selected.kind === "group" ? selected.memberCount + " members · " + (selected.isAdmin ? "Admin" : "Member") : "@" + (selected.person.username ?? "member") + " · " + (otherOnline ? "Active in chat" : "Offline")}</small>{otherTyping && <span className="typing-indicator" aria-live="polite">Typing…</span>}</div>{selected.kind === "direct" && selected.person.username && <Link href={"/u/"+selected.person.username}>View profile ↗</Link>}{selected.kind === "group" && <button type="button" onClick={() => void toggleGroupMembers()}>{showGroupMembers ? "Hide members" : "Members"}</button>}{selected.kind === "group" && selected.isAdmin && <button type="button" onClick={() => void renameGroup()}>Rename</button>}{selected.kind === "group" && selected.isAdmin && <button type="button" onClick={() => { setManagingGroup(value => !value); setCreatingGroup(false); setSearch(""); setResults([]); }}>{managingGroup ? "Done" : "＋ Add members"}</button>}{selected.kind === "group" && <button type="button" onClick={() => void leaveGroup()}>Leave group</button>}{selected.kind === "direct" && <button type="button" onClick={() => void toggleBlock()}>{blocked ? "Unblock" : "Block"}</button>}<button type="button" onClick={() => void reportSelected()}>Report</button></header>
          {showGroupMembers && selected.kind === "group" && <div className="group-members-panel"><div className="group-members-title"><strong>Group members</strong><span>{groupPeople.length} people</span></div>{loadingGroupPeople ? <p className="messages-muted">Loading members…</p> : groupPeople.map(member => <div className="group-member-row" key={member.user_id}><span className="group-member-avatar">{initials(member.profiles?.display_name || "FutureNet member")}</span><span className="group-member-copy"><strong>{member.profiles?.display_name || "FutureNet member"}{member.user_id === userId ? " (You)" : ""}</strong><small>{member.profiles?.username ? "@"+member.profiles.username+" · " : ""}{member.role === "admin" ? "Admin" : "Member"}</small></span>{selected.isAdmin && member.user_id !== userId && <>{member.role !== "admin" && <button type="button" onClick={() => void transferGroupAdmin(member)}>Make admin</button>}<button type="button" onClick={() => void removeGroupMember(member)}>Remove</button></>}</div>)}</div>}
          <div className="chat-history">{messagesLoading ? <p className="messages-muted">Loading messages…</p> : visibleMessages.length === 0 ? <div className="chat-start"><span>✦</span><strong>Say hello.</strong><p>Your private conversation starts here.</p></div> : visibleMessages.map(message => <div key={message.id} className={message.sender_id === userId ? "message-bubble own" : "message-bubble"}>{message.message_type === "voice" ? <div className="voice-message"><span>🎤 Voice note</span>{audioUrls[message.id] ? <audio controls preload="none" src={audioUrls[message.id]} /> : <small>Loading secure audio…</small>}<small>{Math.max(1, Math.round((message.duration_ms ?? 0) / 1000))} sec</small></div> : message.message_type === "image" ? (attachmentUrls[message.id] ? <a href={attachmentUrls[message.id]} target="_blank" rel="noreferrer"><Image className="chat-attachment-image" src={attachmentUrls[message.id]} alt="Shared image" width={320} height={320} unoptimized/></a> : <small>Loading secure image…</small>) : message.message_type === "file" ? (attachmentUrls[message.id] ? <a className="chat-attachment-file" href={attachmentUrls[message.id]} target="_blank" rel="noreferrer">▤ Open attachment</a> : <small>Loading secure file…</small>) : <p>{message.body}</p>}<time>{time(message.created_at)}{selected.otherReadAt && message.sender_id === userId && new Date(selected.otherReadAt).getTime() >= new Date(message.created_at).getTime() ? " · Seen" : ""}</time>{message.sender_id !== userId && <button type="button" className="message-report-button" onClick={() => void reportMessage(message)} aria-label="Report this message">Report</button>}</div>)}</div>
          <form className="message-composer" onSubmit={event => { event.preventDefault(); void sendMessage(); }}><textarea disabled={isBlocked} value={draft} onChange={event => handleDraftChange(event.target.value)} onBlur={stopTyping} placeholder="Write a private message…" rows={1} maxLength={4000} aria-label="Write a private message"/><input ref={attachmentInputRef} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain" onChange={event => { const file = event.target.files?.[0]; if (file) void uploadAttachment(file); event.currentTarget.value = ""; }}/><button type="button" className="attach-file-button" onClick={() => attachmentInputRef.current?.click()} disabled={isBlocked || sending || uploadingAttachment || uploadingVoice}>{uploadingAttachment ? "Uploading…" : "＋ Attach"}</button><button type="button" className={recording ? "voice-record-button recording" : "voice-record-button"} onClick={recording ? stopVoiceRecording : () => void startVoiceRecording()} disabled={isBlocked || sending || uploadingVoice || uploadingAttachment}>{uploadingVoice ? "Uploading…" : recording ? "Stop & send" : "🎙 Voice"}</button><button type="submit" disabled={isBlocked || sending || !draft.trim()}>{sending ? "…" : "Send ↗"}</button></form>
        </> : <div className="chat-empty"><div className="messages-empty-icon">✉</div><h2>Choose a conversation.</h2><p>Search a FutureNet member or create a group chat.</p></div>}
      </section>
    </section>
    <p className="messages-footnote">Private messages · Do not share passwords, OTPs or payment PINs in chat.</p>
  </main>;
}
