"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchPublishedBusinesses } from "@/lib/live-directory";
import { businesses, type Business } from "@/lib/directory";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [items, setItems] = useState<Business[]>([]);
  const [mode, setMode] = useState<"live" | "sample">("sample");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublishedBusinesses(getSupabaseBrowserClient()).then((rows) => {
      if (!active) return;
      if (rows?.length) {
        setItems(rows);
        setMode("live");
      } else {
        setItems(businesses);
        setMode("sample");
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const place = location.trim().toLowerCase();
    return items.filter((item) => {
      const text = [item.name, item.category, item.description, item.area, ...item.services].join(" ").toLowerCase();
      return (!q || text.includes(q)) && (!place || item.area.toLowerCase().includes(place));
    });
  }, [items, query, location]);

  return (
    <main className="site-shell">
      <div className="demo-strip"><span className="demo-strip-dot" />{mode === "live" ? "Published directory listings" : "Sample directory preview"}<Link href="/">Back to home ↗</Link></div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="BizBridge home"><span className="brand-mark">B.</span><span>biz<span className="brand-strong">bridge</span></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation"><Link href="/">Explore</Link><Link href="/search" aria-current="page">Search</Link><Link href="/#privacy">Trust & privacy</Link></nav>
        <Link className="button button-primary" href="/">Explore categories</Link>
      </header>
      <section className="directory-section">
        <div className="section-heading"><div><div className="eyebrow">FIND LOCAL SERVICES</div><h1>Search businesses</h1><p>Search published businesses by name, service, category or area.</p></div></div>
        <form onSubmit={(event) => event.preventDefault()} className="search-panel" style={{ maxWidth: "100%", marginTop: 18 }}>
          <label className="search-field"><span className="search-icon" aria-hidden="true">⌕</span><span className="field-content"><span className="field-label">WHAT DO YOU NEED?</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try electrician, clinic, tuition…" /></span></label>
          <label className="search-field"><span className="location-icon" aria-hidden="true">⌖</span><span className="field-content"><span className="field-label">WHERE?</span><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Area or city" /></span></label>
          <button className="button button-primary" type="submit">Search</button>
        </form>
        <div className="results-toolbar" style={{ marginTop: 28 }}><b>{loading ? "Loading listings…" : results.length + " results"}</b><span className="sort-label">{mode === "live" ? "Live published data" : "Sample data · for preview only"}</span></div>
        {loading ? <div className="empty-state" role="status"><p>Loading public listings…</p></div> : results.length ? (
          <div className="business-list">
            {results.map((item) => (
              <article className="business-card" key={item.id}>
                <div className={"business-avatar " + item.tone}>{item.initials}</div>
                <div className="business-main">
                  <div className="business-title-row"><div className="business-title-wrap"><p className="business-category">{item.category}</p>{item.isDemo === false && item.slug ? <h2><Link href={"/business/" + encodeURIComponent(item.slug)}>{item.name}</Link></h2> : <h2>{item.name}</h2>}</div><span className="demo-badge">{item.isDemo === false ? "LISTED" : "DEMO"}</span></div>
                  <p className="business-description">{item.description}</p>
                  <div className="business-meta"><span>{item.area}</span><span className="meta-separator">·</span><span>{item.isDemo === false ? "Ratings not available" : "Sample rating " + item.rating.toFixed(1)}</span></div>
                  <div className="business-tags">{item.services.slice(0, 3).map((service) => <span className="service-tag" key={service}>{service}</span>)}</div>
                </div>
              </article>
            ))}
          </div>
        ) : <div className="empty-state"><h2>No matching businesses found</h2><p>Try a different service, business name or area.</p><button className="button button-secondary" onClick={() => { setQuery(""); setLocation(""); }}>Clear search</button></div>}
      </section>
      <footer className="site-footer"><div className="footer-bottom"><span>© 2026 BizBridge · Preview</span><Link href="/#privacy">Privacy promise</Link></div></footer>
    </main>
  );
}
