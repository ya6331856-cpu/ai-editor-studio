"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { fetchPublishedBusinesses } from "@/lib/live-directory";
import { businesses, type Business } from "@/lib/directory";
import { getSupabaseBrowserClient } from "@/lib/supabase";

const categoryNames: Record<string, string> = {
  "home-services": "Home services",
  health: "Health",
  education: "Education",
  retail: "Retail",
  "professional-services": "Professional services",
  automotive: "Automotive",
  "food-dining": "Food & dining",
};

function slugForCategory(category: string): string {
  const normalized = category.toLowerCase();
  if (normalized.includes("home")) return "home-services";
  if (normalized.includes("professional")) return "professional-services";
  if (normalized.includes("food")) return "food-dining";
  return normalized.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const categoryName = categoryNames[slug] ?? slug.replace(/-/g, " ");
  const [items, setItems] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"live" | "sample">("sample");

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

  const filtered = useMemo(
    () => items.filter((item) => slugForCategory(item.category) === slug),
    [items, slug],
  );

  return (
    <main className="site-shell">
      <div className="demo-strip">
        <span className="demo-strip-dot" />
        {mode === "live" ? "Published directory listings" : "Sample directory preview"}
        <Link href="/">Back to home ↗</Link>
      </div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="BizBridge home">
          <span className="brand-mark" aria-hidden="true">B.</span>
          <span>biz<span className="brand-strong">bridge</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/">Explore</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#privacy">Trust & privacy</Link>
        </nav>
        <Link className="button button-primary" href="/">Explore all businesses</Link>
      </header>

      <section className="directory-section" aria-labelledby="category-title">
        <div className="section-heading">
          <div>
            <div className="eyebrow">BROWSE BY CATEGORY</div>
            <h1 id="category-title">{categoryName} businesses</h1>
            <p>Explore published local businesses and the services they list.</p>
          </div>
          <Link className="button button-secondary" href="/">All categories</Link>
        </div>

        {loading ? (
          <div className="empty-state" role="status"><h3>Loading businesses…</h3><p>Getting published listings.</p></div>
        ) : filtered.length ? (
          <>
            <div className="results-toolbar">
              <div><b>{filtered.length} {mode === "live" ? "published listings" : "sample listings"}</b></div>
              <span className="sort-label">{mode === "live" ? "Live directory data" : "Illustrative sample data"}</span>
            </div>
            <div className="business-list">
              {filtered.map((business) => (
                <article className="business-card" key={business.id}>
                  <div className={"business-avatar " + business.tone}>{business.initials}</div>
                  <div className="business-main">
                    <div className="business-title-row">
                      <div className="business-title-wrap">
                        <p className="business-category">{business.category}</p>
                        <h2>{business.name}</h2>
                      </div>
                      <span className="demo-badge">{business.isDemo === false ? "LISTED" : "DEMO"}</span>
                    </div>
                    <p className="business-description">{business.description}</p>
                    <div className="business-meta">
                      <span>{business.area}</span>
                      <span className="meta-separator">·</span>
                      <span>{business.isDemo === false ? "Ratings not available" : "Sample rating " + business.rating.toFixed(1)}</span>
                    </div>
                    <div className="business-tags">
                      {business.services.slice(0, 3).map((service) => <span className="service-tag" key={service}>{service}</span>)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">⌕</span>
            <h3>No businesses in this category yet</h3>
            <p>New published businesses will appear here when they join BizBridge.</p>
            <Link className="button button-primary" href="/">Explore other categories</Link>
          </div>
        )}
      </section>

      <footer className="site-footer">
        <div className="footer-bottom">
          <span>© 2026 BizBridge · Preview</span>
          <Link href="/#privacy">Privacy promise</Link>
        </div>
      </footer>
    </main>
  );
}
