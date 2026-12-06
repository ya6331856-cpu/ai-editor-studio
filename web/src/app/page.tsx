"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatCount, navigation } from "@/lib/navigation";

type Post = {
  id: number;
  name: string;
  handle: string;
  initials: string;
  tone: string;
  time: string;
  text: string;
  likes: number;
  comments: number;
  tag?: string;
};

const initialPosts: Post[] = [
  {
    id: 1,
    name: "Aarav Mehta",
    handle: "@aaravcreates",
    initials: "AM",
    tone: "violet",
    time: "18 min",
    text: "A small reminder for every creator: you do not need a perfect setup to start. Share what you know, learn in public, and improve one post at a time. ✨",
    likes: 1280,
    comments: 84,
    tag: "Creator journey",
  },
  {
    id: 2,
    name: "Maya Khan",
    handle: "@mayakhan",
    initials: "MK",
    tone: "coral",
    time: "42 min",
    text: "Working on a new series about turning everyday ideas into useful short videos. What topic would you like me to cover first?",
    likes: 864,
    comments: 39,
    tag: "Community question",
  },
];

const trends = [
  { name: "BuildInPublic", posts: "12.8K posts" },
  { name: "CreatorTips", posts: "8,420 posts" },
  { name: "DesignEveryday", posts: "5,190 posts" },
];

export default function HomePage() {
  const [active, setActive] = useState("Home");
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState("");
  const [liked, setLiked] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  const filteredTrends = useMemo(
    () => trends.filter((trend) => trend.name.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  function publishPost() {
    const text = draft.trim();
    if (!text) {
      setNotice("Write something before sharing your post.");
      return;
    }
    setPosts((current) => [
      {
        id: Date.now(),
        name: "You",
        handle: "@yourprofile",
        initials: "YO",
        tone: "mint",
        time: "just now",
        text,
        likes: 0,
        comments: 0,
        tag: "Your post",
      },
      ...current,
    ]);
    setDraft("");
    setNotice("Your post has been added to this local preview.");
  }

  return (
    <main className="app-shell">
      <header className="mobile-header">
        <Link className="brand" href="/" aria-label="FutureNet Social home">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <div className="mobile-header-actions"><Link className="header-auth-link" href="/login">Sign in</Link><button className="icon-button" aria-label="Open messages" onClick={() => setActive("Messages")}>✉</button></div>
      </header>

      <aside className="sidebar">
        <Link className="brand desktop-brand" href="/">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={active === item.label ? "nav-item active" : "nav-item"}
              key={item.label}
              onClick={() => setActive(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>{item.label}
              {item.label === "Messages" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link className="mini-profile" href="/login" aria-label="Sign in or create your FutureNet account">
            <div className="avatar mint">YO</div>
            <div><strong>Your profile</strong><span>@yourprofile</span></div>
            <span className="more">···</span>
          </div>
          <p className="sidebar-foot">A better space to be social.</p>
        </div>
      </aside>

      <section className="main-column">
        <div className="topline">
          <div><span className="eyebrow">YOUR COMMUNITY</span><h1>{active === "Home" ? "Your feed" : active}</h1></div>
          <div className="top-actions"><span className="preview-pill">PREVIEW</span><Link className="header-auth-link" href="/login">Sign in</Link><button className="icon-button" aria-label="Notifications">♧</button></div>
        </div>
        {active !== "Home" && (
          <div className="section-notice">
            <span className="notice-icon">✦</span>
            <div><strong>{active === "Create" ? "Create something worth sharing." : `${active} is part of the foundation.`}</strong><p>{active === "Create" ? "Start with a text post. Photo and video uploads will be connected after secure media storage is ready." : "This is an interactive product preview. Account sync and live services will be connected in a later step."}</p></div>
          </div>
        )}
        <div className="composer card">
          <div className="avatar mint">YO</div>
          <div className="composer-content">
            <label className="sr-only" htmlFor="post-draft">Write a post</label>
            <textarea id="post-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="What would you like to share?" rows={2} />
            <div className="composer-footer">
              <div className="composer-tools"><span>▧ <small>Photo</small></span><span>▷ <small>Video</small></span><span>☺ <small>Feeling</small></span></div>
              <button className="primary-button" onClick={publishPost}>Share post <span>↗</span></button>
            </div>
          </div>
        </div>
        {notice && <p className="inline-notice" role="status">{notice}</p>}

        <div className="feed-heading"><h2>For you</h2><button className="text-button" onClick={() => setPosts([...initialPosts])}>Refresh feed ↻</button></div>
        <div className="feed-list">
          {posts.map((post) => (
            <article className="post card" key={post.id}>
              <div className="post-header">
                <div className={`avatar ${post.tone}`}>{post.initials}</div>
                <div className="post-author"><strong>{post.name}</strong><span>{post.handle} · {post.time}</span></div>
                {post.tag && <span className="post-tag">{post.tag}</span>}
                <button className="more-button" aria-label={`More options for ${post.name}'s post`}>···</button>
              </div>
              <p className="post-copy">{post.text}</p>
              <div className="post-stats"><span>{formatCount(post.likes + (liked.includes(post.id) ? 1 : 0))} appreciations</span><span>{post.comments} comments</span></div>
              <div className="post-actions">
                <button className={liked.includes(post.id) ? "post-action selected" : "post-action"} onClick={() => setLiked((current) => current.includes(post.id) ? current.filter((id) => id !== post.id) : [...current, post.id])}>
                  <span>♡</span> Appreciate
                </button>
                <button className="post-action" onClick={() => setNotice("Comments will be connected when messaging and feed services are added.")}><span>◯</span> Comment</button>
                <button className="post-action" onClick={() => setNotice("Sharing will be enabled with account and privacy controls.")}><span>↗</span> Share</button>
              </div>
            </article>
          ))}
        </div>
        <p className="demo-caption">Preview content · No real accounts or posts are connected yet.</p>
      </section>

      <aside className="right-column">
        <div className="search-box"><span>⌕</span><input aria-label="Search trends" placeholder="Search FutureNet" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <section className="side-card ai-card">
          <div className="ai-orb">✦</div>
          <span className="eyebrow">YOUR AI COMPANION</span>
          <h2>Big ideas, less busywork.</h2>
          <p>Your personal assistant will help plan content, prepare posts, and keep your creative work moving.</p>
          <button className="ai-button" onClick={() => setNotice("The FutureNet AI assistant will be connected after the secure account and AI service foundation.")}>Meet your AI assistant <span>↗</span></button>
          <span className="coming-label">COMING IN A FUTURE STAGE</span>
        </section>
        <section className="side-card trends-card" id="explore">
          <div className="side-title"><h2>What&apos;s happening</h2><span>↗</span></div>
          {filteredTrends.length ? filteredTrends.map((trend, index) => (
            <button className="trend-row" key={trend.name} onClick={() => setNotice(`Explore topic: #${trend.name} — discovery is preview-only right now.`)}>
              <span className="trend-number">0{index + 1}</span><span><strong>#{trend.name}</strong><small>{trend.posts}</small></span><span className="trend-arrow">↗</span>
            </button>
          )) : <p className="empty-search">No matching topics yet.</p>}
          <button className="show-more" onClick={() => setSearch("")}>Show all topics</button>
        </section>
        <section className="side-card creator-card" id="creator">
          <div className="creator-icon">▧</div><div><strong>Creator space</strong><p>Tools for your next big idea.</p></div>
          <button aria-label="Open creator space" onClick={() => setActive("Creator studio")}>↗</button>
        </section>
        <footer className="right-footer">About · Guidelines · Privacy · Help<br />© 2026 FutureNet Labs</footer>
      </aside>

      <button className="floating-ai" aria-label="Open AI assistant" onClick={() => setNotice("AI assistant is planned for a later stage.")}>✦</button>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.map((item) => (
          <button key={item.label} className={active === item.label ? "mobile-nav-item active" : "mobile-nav-item"} onClick={() => setActive(item.label)}>
            <span>{item.icon}</span><small>{item.label}</small>
          </button>
        ))}
      </nav>
    </main>
  );
}
