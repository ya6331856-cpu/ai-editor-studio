"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type PublicProfile = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  logo_url: string | null;
  category?: { name?: string | null } | null;
  business_locations?: Array<{ area?: string | null; city?: string | null; state?: string | null; is_primary?: boolean | null }> | null;
  business_services?: Array<{ price_from?: number | null; currency?: string | null; services?: { name?: string | null; description?: string | null } | null }> | null;
};

export default function BusinessProfilePage() {
  const params = useParams<{ slug: string }>();
  const [business, setBusiness] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setUnavailable(true);
      setLoading(false);
      return;
    }

    supabase
      .from("businesses")
      .select("id, slug, name, description, cover_url, logo_url, category:categories(name), business_locations(area, city, state, is_primary), business_services(price_from, currency, services(name, description))")
      .eq("slug", params.slug)
      .eq("status", "published")
      .eq("is_active", true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) setUnavailable(true);
        else setBusiness(data as unknown as PublicProfile);
        setLoading(false);
      });

    return () => { active = false; };
  }, [params.slug]);

  const location = business?.business_locations?.find((item) => item.is_primary) ?? business?.business_locations?.[0];
  const locationLabel = [location?.area, location?.city, location?.state].filter(Boolean).join(", ");

  return (
    <main className="site-shell">
      <div className="demo-strip"><span className="demo-strip-dot" /> Public business profile · Guest access <Link href="/search">Back to search ↗</Link></div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="BizBridge home"><span className="brand-mark">B.</span><span>biz<span className="brand-strong">bridge</span></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation"><Link href="/">Explore</Link><Link href="/search">Search</Link><Link href="/#privacy">Trust & privacy</Link></nav>
        <Link className="button button-primary" href="/search">Explore businesses</Link>
      </header>

      {loading ? (
        <section className="directory-section"><div className="empty-state" role="status"><h2>Loading business profile…</h2><p>Checking published public details.</p></div></section>
      ) : unavailable || !business ? (
        <section className="directory-section"><div className="empty-state"><h2>Business profile not available</h2><p>This listing may be unpublished, inactive, or the address may be incorrect.</p><Link className="button button-primary" href="/search">Return to search</Link></div></section>
      ) : (
        <section className="directory-section">
          <div className="section-heading">
            <div><div className="eyebrow">PUBLISHED BUSINESS</div><h1>{business.name}</h1><p>{business.category?.name ?? "Local business"}{locationLabel ? " · " + locationLabel : ""}</p></div>
            <span className="demo-badge">LISTED</span>
          </div>
          {business.cover_url ? <div style={{ width: "100%", height: "clamp(160px, 28vw, 300px)", overflow: "hidden", borderRadius: 18, marginBottom: 26, background: "var(--surface-soft)" }}><img src={business.cover_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div> : null}
          <div className="business-card" style={{ alignItems: "flex-start" }}>
            <div className="business-avatar mint">{business.logo_url ? <img src={business.logo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} /> : business.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>
            <div className="business-main">
              <p className="business-category">{business.category?.name ?? "Local business"}</p>
              <h2>{business.name}</h2>
              <p className="business-description">{business.description || "Business details will be updated soon."}</p>
              <div className="business-meta"><span>{locationLabel || "Location not provided"}</span><span className="meta-separator">·</span><span>Ratings not available</span></div>
              <div className="business-tags"><span className="service-tag">Published listing</span><span className="service-tag">Not yet verified</span></div>
            </div>
          </div>

          <div className="section-heading" style={{ marginTop: 38 }}><div><div className="eyebrow">WHAT THEY OFFER</div><h2>Services</h2><p>Services and prices shown only when provided by the business.</p></div></div>
          {business.business_services?.length ? (
            <div className="business-list">
              {business.business_services.map((item, index) => (
                <article className="business-card" key={item.services?.name ?? index}>
                  <div className="business-main"><h3>{item.services?.name ?? "Service"}</h3><p className="business-description">{item.services?.description ?? "Service details not provided."}</p>{item.price_from != null ? <strong>From {item.currency ?? "INR"} {item.price_from}</strong> : <span className="sort-label">Price on enquiry</span>}</div>
                </article>
              ))}
            </div>
          ) : <div className="empty-state"><p>Service details have not been added yet.</p></div>}

          <div className="privacy-note" style={{ marginTop: 30 }}><strong>Your privacy matters</strong><p>Business private contact details are not displayed on this public profile. You choose if and when to share information for a specific enquiry.</p></div>
          <div style={{ marginTop: 24 }}><Link className="button button-primary" href="/search">Back to search</Link></div>
        </section>
      )}
      <footer className="site-footer"><div className="footer-bottom"><span>© 2026 BizBridge · Preview</span><Link href="/#privacy">Privacy promise</Link></div></footer>
    </main>
  );
}
