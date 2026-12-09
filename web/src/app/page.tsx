"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import AuthDialog from "@/components/auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { fetchPublishedBusinesses } from "@/lib/live-directory";
import {
  businesses,
  categoryFilters,
  filterBusinesses,
  mayShareCustomerDetails,
  type Business,
} from "@/lib/directory";

type Dialog = "request" | "listing" | null;
type View = "list" | "map";

const categoryDatabaseNames: Record<string, string> = {
  "Home services": "Home Services",
  Health: "Health",
  Education: "Education",
  Retail: "Retail",
  Professional: "Professional Services",
  Automotive: "Automotive",
  Food: "Food & Dining",
};

const categoryIcons: Record<string, string> = {
  All: "✨",
  "Home services": "🏡",
  Health: "🩺",
  Education: "🎓",
  Retail: "🛍️",
  Professional: "💼",
  Automotive: "🚗",
  Food: "🍽️",
};

function Logo() {
  return (
    <a className="brand" href="#top" aria-label="BizBridge home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" role="img">
          <path d="M16 3.5c-6.1 0-11 4.8-11 10.8 0 8.2 11 14.2 11 14.2s11-6 11-14.2c0-6-4.9-10.8-11-10.8Z" fill="currentColor" opacity=".18" />
          <path d="M16 6.5a7.5 7.5 0 0 0-7.5 7.5c0 5.5 7.5 9.8 7.5 9.8s7.5-4.3 7.5-9.8A7.5 7.5 0 0 0 16 6.5Z" fill="currentColor" />
          <circle cx="16" cy="14" r="2.6" fill="#fff" />
        </svg>
      </span>
      <span>biz<span className="brand-strong">bridge</span></span>
    </a>
  );
}

function VerifiedMark() {
  return (
    <span className="verified-mark" aria-label="Demo verification indicator">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.2 9.8 2l2-.1.8 1.8 1.6 1.1-.5 1.9.5 1.9-1.6 1.1-.8 1.8-2-.1L8 13.8l-1.8-.6-2 .1-.8-1.8-1.6-1.1.5-1.9-.5-1.9 1.6-1.1.8-1.8 2 .1L8 1.2Z" fill="currentColor" />
        <path d="m4.9 7.7 2 2 4.2-4.2" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function MapPreview({
  items,
  onSelect,
}: {
  items: Business[];
  onSelect: (business: Business) => void;
}) {
  const positions = [
    { left: "19%", top: "24%" },
    { left: "48%", top: "17%" },
    { left: "72%", top: "35%" },
    { left: "34%", top: "65%" },
    { left: "65%", top: "72%" },
    { left: "84%", top: "57%" },
  ];

  return (
    <div className="map-frame" aria-label="Illustrative local business map">
      <div className="map-toolbar">
        <span className="map-live-dot" />
        <span>Bilariyaganj area</span>
        <span className="map-scale">Illustrative map · not to scale</span>
      </div>
      <div className="map-canvas">
        <svg className="map-art" viewBox="0 0 800 500" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-40 100 C140 160 190 10 360 110 S620 185 850 80" />
          <path d="M-30 300 C150 225 240 380 400 280 S650 210 850 350" />
          <path d="M170 -30 C240 100 130 180 250 290 S300 430 250 540" />
          <path d="M540 -30 C450 120 610 190 525 300 S560 420 650 540" />
          <path className="minor-road" d="M20 210 L780 210 M20 405 L780 405 M95 0 L95 500 M390 0 L390 500 M730 0 L730 500" />
        </svg>
        <div className="map-park park-one" />
        <div className="map-park park-two" />
        <span className="map-place place-one">Main Market</span>
        <span className="map-place place-two">Station Road</span>
        <span className="map-place place-three">Civil Lines</span>
        {items.map((business, index) => {
          const pos = positions[index % positions.length];
          return (
            <button
              key={business.id}
              type="button"
              className="map-pin"
              style={pos}
              onClick={() => onSelect(business)}
              aria-label={"Open " + business.name}
            >
              <span>{business.initials.slice(0, 1)}</span>
            </button>
          );
        })}
        <div className="map-legend">
          <span><i /> {items.every((item) => item.isDemo !== false) ? "Demo business locations" : "Illustrative listing positions"}</span>
          <span className="legend-hint">Select a pin to preview a listing</span>
        </div>
      </div>
    </div>
  );
}

function BusinessCard({
  business,
  onDetails,
  onRequest,
}: {
  business: Business;
  onDetails: (business: Business) => void;
  onRequest: (business: Business) => void;
}) {
  return (
    <article className="business-card">
      <div className={"business-avatar " + business.tone}>{business.initials}</div>
      <div className="business-main">
        <div className="business-title-row">
          <div className="business-title-wrap">
            <p className="business-category">{business.category}</p>
            <h3>{business.name}</h3>
          </div>
          <span className="demo-badge">{business.isDemo === false ? "LISTED" : "DEMO"}</span>
        </div>
        <p className="business-description">{business.description}</p>
        <div className="business-meta">
          {business.isDemo !== false ? (
            <><span className="rating"><b>★</b> {business.rating.toFixed(1)} <small>({business.reviewCount} demo reviews)</small></span><span className="meta-separator">·</span><span>{business.distance}</span><span className="meta-separator">·</span><span className={business.open ? "open-now" : "closed-now"}>{business.open ? "Open today" : "Closed now"}</span></>
          ) : <><span>{business.area}</span><span className="meta-separator">·</span><span>New listing · ratings not available</span></>}
        </div>
        <div className="business-tags">
          <span className="verification-tag"><VerifiedMark /> {business.verificationLabel}</span>
          {business.services.slice(0, 2).map((service) => <span className="service-tag" key={service}>{service}</span>)}
        </div>
        <div className="business-actions">
          <button className="button button-secondary" type="button" onClick={() => onDetails(business)}>View profile</button>
          <button className="button button-primary" type="button" onClick={() => onRequest(business)}>Request service <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("Bilariyaganj, Azamgarh");
  const [category, setCategory] = useState("All");
  const [view, setView] = useState<View>("list");
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [requestDetails, setRequestDetails] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [consentToShare, setConsentToShare] = useState(false);
  const [sortBy, setSortBy] = useState<"recommended" | "rating" | "distance">("recommended");
  const [listingName, setListingName] = useState("");
  const [listingCategory, setListingCategory] = useState("Home services");
  const [listingDescription, setListingDescription] = useState("");
  const [listingArea, setListingArea] = useState("");
  const [listingCity, setListingCity] = useState("");
  const [listingState, setListingState] = useState("");
  const [listingPostalCode, setListingPostalCode] = useState("");
  const [listingSubmitting, setListingSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authIntent, setAuthIntent] = useState<Dialog>(null);
  const [directoryBusinesses, setDirectoryBusinesses] = useState<Business[]>(businesses);
  const [directoryMode, setDirectoryMode] = useState<"sample" | "live">("sample");

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublishedBusinesses(getSupabaseBrowserClient()).then((rows) => {
      if (!active || !rows?.length) return;
      setDirectoryBusinesses(rows);
      setDirectoryMode("live");
    });
    return () => { active = false; };
  }, []);

  const filteredBusinesses = useMemo(() => {
    const filtered = filterBusinesses(directoryBusinesses, search, category, location);
    if (sortBy === "rating") return [...filtered].sort((a, b) => b.rating - a.rating);
    if (sortBy === "distance") return [...filtered].sort((a, b) => Number.parseFloat(a.distance) - Number.parseFloat(b.distance));
    return filtered;
  }, [directoryBusinesses, search, category, location, sortBy]);

  function openListing() {
    if (!user) {
      setAuthIntent("listing");
      setAuthOpen(true);
      return;
    }
    setDialog("listing");
    setToast("");
  }

  function openRequest(business?: Business) {
    if (business) setSelectedBusiness(business);
    if (!user) {
      setAuthIntent("request");
      setAuthOpen(true);
      return;
    }
    setRequestDetails("");
    setPreferredDate("");
    setConsentToShare(false);
    setDialog("request");
    setToast("");
  }

  function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requestDetails.trim()) {
      setToast("Please describe the service you need.");
      return;
    }
    if (selectedBusiness && !mayShareCustomerDetails({
      customerStartedRequest: true,
      explicitConsent: consentToShare,
      selectedBusinessId: selectedBusiness.id,
    })) {
      setToast("Please confirm that you want to share this request with the selected business.");
      return;
    }
    setDialog(null);
    setToast("Demo only: your request stayed in this browser. No phone number or data was sent.");
  }

  async function submitListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setToast("Business application service is not configured yet.");
      return;
    }

    setListingSubmitting(true);
    setToast("");
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        setToast("Your session has expired. Please sign in again.");
        return;
      }

      const categoryName = categoryDatabaseNames[listingCategory];
      const { data: categoryRow, error: categoryError } = await supabase
        .from("categories")
        .select("id")
        .eq("name", categoryName)
        .eq("is_active", true)
        .maybeSingle();

      if (categoryError || !categoryRow) {
        setToast("This category is not available right now. Please try another.");
        return;
      }

      const { error } = await supabase.from("business_applications").insert({
        owner_user_id: authData.user.id,
        business_name: listingName.trim(),
        category_id: categoryRow.id,
        description: listingDescription.trim(),
        area: listingArea.trim(),
        city: listingCity.trim(),
        state: listingState.trim(),
        postal_code: listingPostalCode.trim(),
        status: "pending",
      });

      if (error) {
        setToast("We could not submit your application. Please check the details and try again.");
        return;
      }

      setDialog(null);
      setListingName("");
      setListingDescription("");
      setListingArea("");
      setListingCity("");
      setListingState("");
      setListingPostalCode("");
      setToast("Business application submitted. It will stay private until the review process is complete.");
    } catch {
      setToast("A connection issue stopped the application. Please try again.");
    } finally {
      setListingSubmitting(false);
    }
  }

  return (
    <main id="top" className="site-shell" data-theme={theme}>
      <div className="demo-strip">
        <span className="demo-strip-dot" />
        {directoryMode === "live" ? "Published business listings · Map positions are illustrative · Requests are not live yet" : "Product preview · Sample businesses and reviews only · No real requests are sent"}
        <a href="#privacy">Privacy promise <span aria-hidden="true">↗</span></a>
      </div>

      <header className="site-header">
        <Logo />
        <nav className="desktop-nav" aria-label="Main navigation">
          <a className="active" href="#explore">Explore</a>
          <a href="#how-it-works">How it works</a>
          <a href="#businesses">For businesses</a>
          <a href="#privacy">Trust & privacy</a>
        </nav>
        <div className="header-actions">
          <button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === "light" ? "dark" : "light")} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " theme"} aria-pressed={theme === "dark"}><span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span><span className="theme-toggle-label">{theme === "light" ? "Dark" : "Light"}</span></button>
          {user ? (
            <button className="button button-quiet" type="button" onClick={async () => { await getSupabaseBrowserClient()?.auth.signOut(); }} title={user.email ?? "Signed in"}>Sign out</button>
          ) : (
            <button className="button button-quiet" type="button" onClick={() => setAuthOpen(true)}>Sign in</button>
          )}
          <button className="button button-quiet" type="button" onClick={openListing}>Business sign up</button>
          <button className="button button-primary header-cta" type="button" onClick={openListing}>List your business <span aria-hidden="true">↗</span></button>
        </div>
      </header>

      <section className="hero" id="explore">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> LOCAL DISCOVERY, BUILT ON TRUST</div>
          <h1>Find the right business.<br /><em>On your terms.</em></h1>
          <p className="hero-description">Discover local businesses and services, compare your options, and connect only when you choose. No spam. No surprise calls.</p>
          <div className="search-panel">
            <label className="search-field">
              <span className="search-icon">⌕</span>
              <span className="field-content">
                <span className="field-label">What do you need?</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Electrician, clinic, coaching, shop…" aria-label="Search businesses or services" />
              </span>
            </label>
            <span className="search-divider" />
            <label className="search-field location-field">
              <span className="location-icon">⌖</span>
              <span className="field-content">
                <span className="field-label">Where?</span>
                <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Enter city or area" aria-label="Search location" />
              </span>
            </label>
            <button className="search-button" type="button" onClick={() => document.getElementById("businesses")?.scrollIntoView({ behavior: "smooth" })}>Search <span aria-hidden="true">↗</span></button>
          </div>
          <div className="hero-footnote"><span className="tiny-shield">✓</span> Your number stays private until you choose to share it.</div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="visual-glow" />
          <div className="visual-map-card">
            <div className="visual-map-top"><span className="visual-dot" /><span>Local businesses</span><span className="visual-map-menu">···</span></div>
            <div className="visual-map-lines">
              <i className="visual-road road-a" /><i className="visual-road road-b" /><i className="visual-road road-c" /><i className="visual-road road-d" />
              <span className="visual-pin pin-a">⌂</span><span className="visual-pin pin-b">✚</span><span className="visual-pin pin-c">▤</span><span className="visual-pin pin-d">◇</span>
              <span className="visual-place place-a">Main Market</span><span className="visual-place place-b">Station Road</span>
            </div>
            <div className="visual-map-bottom"><span>✓ Independently listed businesses</span><b>Explore map ↗</b></div>
          </div>
          <div className="floating-profile">
            <div className="floating-avatar">AS</div>
            <div><b>Verified business</b><span>Local service provider</span></div>
            <VerifiedMark />
          </div>
          <div className="privacy-float"><span>⌑</span><div><b>Your privacy matters</b><small>No unsolicited calls</small></div></div>
          <div className="visual-caption">DISCOVER · COMPARE · CONNECT</div>
        </div>
      </section>

      <section className="trust-row" aria-label="Platform commitments">
        <div><span className="trust-icon">✓</span><span><b>Free basic listing</b><small>For every eligible business</small></span></div>
        <div><span className="trust-icon">⌑</span><span><b>No data selling</b><small>Your details are not a product</small></span></div>
        <div><span className="trust-icon">↗</span><span><b>Choice-first contact</b><small>You decide who can reach you</small></span></div>
        <div><span className="trust-icon">✳</span><span><b>Clear business details</b><small>Verification shown honestly</small></span></div>
      </section>

      <section className="directory-section" id="businesses">
        <div className="section-heading">
          <div><div className="eyebrow">YOUR NEIGHBOURHOOD, MADE SIMPLE</div><h2>Explore businesses near you</h2><p>{directoryMode === "live" ? "Browse published business profiles. Map preview positions are illustrative." : "Browse the sample directory or switch to the map preview."}</p></div>
          <div className="view-switch" role="group" aria-label="Choose result view">
            <button type="button" className={view === "list" ? "view-button selected" : "view-button"} onClick={() => setView("list")}><span>☷</span> List</button>
            <button type="button" className={view === "map" ? "view-button selected" : "view-button"} onClick={() => setView("map")}><span>⌖</span> Map</button>
          </div>
        </div>

        <div className="category-row" role="group" aria-label="Filter by business category">
          {categoryFilters.map((item) => (
            <button key={item} type="button" className={category === item ? "category-chip selected" : "category-chip"} onClick={() => setCategory(item)}>
              <span>{categoryIcons[item] ?? "◇"}</span>{item}
            </button>
          ))}
        </div>

        <div className="results-toolbar">
          <div><b>{filteredBusinesses.length} {directoryMode === "live" ? "published listings" : "sample businesses"}</b><span> near {location || "your area"}</span></div>
          <label className="sort-label">Sort by <select aria-label="Sort businesses" value={sortBy} onChange={(event) => setSortBy(event.target.value as "recommended" | "rating" | "distance")}><option value="recommended">Recommended</option><option value="rating">Top rated</option><option value="distance">Nearest first</option></select></label>
        </div>

        {view === "list" ? (
          <div className="directory-layout">
            <div className="business-list">
              {filteredBusinesses.length ? filteredBusinesses.map((business) => (
                <BusinessCard key={business.id} business={business} onDetails={setSelectedBusiness} onRequest={openRequest} />
              )) : (
                <div className="empty-state"><span>⌕</span><h3>No matches in this demo</h3><p>Try another category or a broader search term.</p><button className="button button-secondary" type="button" onClick={() => { setSearch(""); setCategory("All"); }}>Clear filters</button></div>
              )}
              <div className="load-more-note">{directoryMode === "live" ? "Showing published businesses from the BizBridge directory." : "You’re viewing sample listings. Real businesses will appear after onboarding."}</div>
            </div>
            <aside className="directory-aside">
              <MapPreview items={filteredBusinesses} onSelect={setSelectedBusiness} />
              <div className="aside-note"><span className="aside-note-icon">✳</span><div><b>Know before you connect</b><p>Check the business profile, services and verification details before sending a request.</p></div></div>
            </aside>
          </div>
        ) : (
          <div className="map-view-panel">
            <MapPreview items={filteredBusinesses} onSelect={setSelectedBusiness} />
            <div className="map-results">
              <div className="map-results-title"><b>Businesses in this view</b><span>{filteredBusinesses.length} results</span></div>
              {filteredBusinesses.map((business) => (
                <button type="button" className="map-result-row" key={business.id} onClick={() => setSelectedBusiness(business)}>
                  <span className={"mini-business-avatar " + business.tone}>{business.initials}</span>
                  <span><b>{business.name}</b><small>{business.category} · {business.distance}</small></span>
                  <span className="map-result-arrow">↗</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-intro"><div className="eyebrow">SIMPLE BY DESIGN</div><h2>From discovery<br />to service, <em>your way.</em></h2><p>A clearer way to find a provider and stay in control of every interaction.</p></div>
        <div className="steps-grid">
          <article><span className="step-number">01</span><div className="step-icon">⌕</div><h3>Discover</h3><p>Search local businesses by service, category or location.</p></article>
          <article><span className="step-number">02</span><div className="step-icon">◇</div><h3>Compare</h3><p>Review services, pricing information and verification details.</p></article>
          <article><span className="step-number">03</span><div className="step-icon">↗</div><h3>Connect</h3><p>Send a request to the business you choose. No bulk lead sharing.</p></article>
          <article><span className="step-number">04</span><div className="step-icon">✓</div><h3>Book with confidence</h3><p>Keep communication and booking details organised in one place.</p></article>
        </div>
      </section>

      <section className="business-cta" id="for-businesses">
        <div className="business-cta-mark">B.</div>
        <div className="business-cta-copy"><div className="eyebrow">GROW WITHOUT THE NOISE</div><h2>Your business deserves to be found.</h2><p>Create a free basic profile. Add your services, build trust and hear from customers who choose to contact you.</p></div>
        <div className="business-cta-action"><button className="button button-primary" type="button" onClick={openListing}>Create free listing <span aria-hidden="true">↗</span></button><small>Basic business listing · Free for life</small></div>
      </section>

      <section className="privacy-section" id="privacy">
        <div className="privacy-heading"><div className="eyebrow">A PROMISE WE BUILD INTO THE PRODUCT</div><h2>Useful connections.<br /><em>Not unwanted attention.</em></h2><p>Your phone number and personal details should never become a sales product.</p></div>
        <div className="privacy-points">
          <div><span>01</span><b>No selling customer data</b><p>We do not sell customer phone numbers, emails or browsing activity for marketing.</p></div>
          <div><span>02</span><b>No calls just for browsing</b><p>Viewing a profile or signing in does not notify businesses or reveal your number.</p></div>
          <div><span>03</span><b>Share only by choice</b><p>Information is shared with a selected provider only when you start a request and consent to the specific sharing.</p></div>
          <div><span>04</span><b>Control your updates</b><p>Marketing notifications are opt-in, with simple controls to change your preferences.</p></div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-top"><div><Logo /><p>Helping people discover businesses with more clarity and control.</p></div><div className="footer-links"><a href="#explore">Explore</a><a href="#businesses">For businesses</a><a href="#privacy">Privacy promise</a><a href="#how-it-works">How it works</a></div><div className="footer-free"><b>Basic listing is free.</b><span>Better tools when you need them.</span></div></div>
        <div className="footer-bottom"><span>© 2026 BizBridge · Working name, subject to availability checks</span><span>Preview only · No real customer data collected</span></div>
      </footer>

      {selectedBusiness && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedBusiness(null); }}>
          <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title">
            <button className="modal-close" type="button" onClick={() => setSelectedBusiness(null)} aria-label="Close business profile">×</button>
            <div className="profile-header">
              <div className={"business-avatar profile-avatar " + selectedBusiness.tone}>{selectedBusiness.initials}</div>
              <div><span className="demo-badge">{selectedBusiness.isDemo === false ? "PUBLISHED LISTING" : "DEMO PROFILE"}</span><h2 id="profile-title">{selectedBusiness.name}</h2><p>{selectedBusiness.category} · {selectedBusiness.area}</p></div>
            </div>
            <div className="profile-verification"><VerifiedMark /><span><b>{selectedBusiness.verificationLabel}</b><small>{selectedBusiness.isDemo === false ? "This listing has not completed BizBridge verification." : "Illustrative badge only — no real verification has been performed."}</small></span></div>
            <p className="profile-description">{selectedBusiness.description}</p>
            {selectedBusiness.isDemo !== false && <div className="profile-stats"><div><b>{selectedBusiness.rating.toFixed(1)} ★</b><small>Sample rating</small></div><div><b>{selectedBusiness.distance}</b><small>Approx. distance</small></div><div><b>{selectedBusiness.open ? "Open" : "Closed"}</b><small>Sample hours</small></div></div>}
            <h3>{selectedBusiness.isDemo === false ? "Listed services" : "Services shown in this preview"}</h3>
            <div className="profile-services">{selectedBusiness.services.map((service) => <span key={service}>{service}</span>)}</div>
            <div className="profile-privacy"><span>⌑</span><p>This profile preview does not show a private phone number. You decide whether to send an enquiry.</p></div>
            <button className="button button-primary profile-request" type="button" onClick={() => openRequest(selectedBusiness)}>Request this service <span aria-hidden="true">↗</span></button>
          </section>
        </div>
      )}

      {dialog && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          {dialog === "request" ? (
            <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="request-title">
              <button className="modal-close" type="button" onClick={() => setDialog(null)} aria-label="Close request form">×</button>
              <div className="dialog-icon">↗</div><div className="eyebrow">YOU ARE IN CONTROL</div>
              <h2 id="request-title">Request a service</h2>
              <p className="dialog-description">{selectedBusiness ? (selectedBusiness.isDemo === false ? "Requests are not connected yet. This is a preview for " + selectedBusiness.name + "." : "Send a demo request to " + selectedBusiness.name + ".") : "Describe what you need and choose a provider after comparing options."}</p>
              <form onSubmit={submitRequest}>
                <label className="form-label">What do you need? <textarea required rows={4} value={requestDetails} onChange={(event) => setRequestDetails(event.target.value)} placeholder="Describe the service, issue or work…" /></label>
                <label className="form-label">Preferred date <input type="date" value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} /></label>
                {selectedBusiness && <label className="consent-row"><input type="checkbox" checked={consentToShare} onChange={(event) => setConsentToShare(event.target.checked)} required /><span>I choose to share this service request with {selectedBusiness.name}.</span></label>}
                <div className="form-privacy-note"><span>⌑</span><p>Preview only: this form does not send or store your request and does not share your number.</p></div>
                <button className="button button-primary form-submit" type="submit">Preview request <span aria-hidden="true">↗</span></button>
              </form>
            </section>
          ) : (
            <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="listing-title">
              <button className="modal-close" type="button" onClick={() => setDialog(null)} aria-label="Close listing form">×</button>
              <div className="dialog-icon">B.</div><div className="eyebrow">FREE BASIC LISTING</div>
              <h2 id="listing-title">Put your business on the map.</h2>
              <p className="dialog-description">Submit your business details for review. Your listing will not become public until it is approved.</p>
              <form onSubmit={submitListing}>
                <label className="form-label">Business name <input required minLength={2} maxLength={120} value={listingName} onChange={(event) => setListingName(event.target.value)} placeholder="Your registered or trading name" /></label>
                <label className="form-label">Business category <select value={listingCategory} onChange={(event) => setListingCategory(event.target.value)}>{categoryFilters.filter((item) => item !== "All").map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="form-label">Business description <textarea required minLength={20} maxLength={3000} rows={3} value={listingDescription} onChange={(event) => setListingDescription(event.target.value)} placeholder="Describe your business and the services you provide…" /></label>
                <label className="form-label">Area / locality <input required minLength={2} maxLength={120} value={listingArea} onChange={(event) => setListingArea(event.target.value)} placeholder="Neighbourhood or locality" /></label>
                <div className="form-grid">
                  <label className="form-label">City <input required minLength={2} maxLength={120} value={listingCity} onChange={(event) => setListingCity(event.target.value)} placeholder="City" /></label>
                  <label className="form-label">State <input required minLength={2} maxLength={120} value={listingState} onChange={(event) => setListingState(event.target.value)} placeholder="State" /></label>
                </div>
                <label className="form-label">PIN code <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={listingPostalCode} onChange={(event) => setListingPostalCode(event.target.value.replace(/\\D/g, "").slice(0, 6))} placeholder="6-digit PIN code" /></label>
                <div className="form-privacy-note"><span>⌑</span><p>This application is visible only to you and authorized BizBridge reviewers. It does not publish your listing or share customer data.</p></div>
                <button className="button button-primary form-submit" type="submit" disabled={listingSubmitting}>{listingSubmitting ? "Submitting…" : "Submit for review"} <span aria-hidden="true">↗</span></button>
              </form>
            </section>
          )}
        </div>
      )}

      {authOpen && (
        <AuthDialog
          onClose={() => { setAuthOpen(false); setAuthIntent(null); }}
          onAuthenticated={(authenticatedUser) => {
            setUser(authenticatedUser);
            setAuthOpen(false);
            if (authIntent) setDialog(authIntent);
            setAuthIntent(null);
          }}
        />
      )}

      {toast && <div className="toast" role="status"><span>✓</span>{toast}<button type="button" onClick={() => setToast("")} aria-label="Dismiss message">×</button></div>}
    </main>
  );
}
