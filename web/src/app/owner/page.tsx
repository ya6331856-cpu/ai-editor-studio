"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import AuthDialog from "@/components/auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type OwnerBusiness = { id: string; name: string; slug: string; status: string };
type Membership = { role: "owner" | "manager" | "staff"; business: OwnerBusiness | null };

export default function OwnerDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadMemberships = useCallback(async (currentUser: User | null) => {
    if (!currentUser) { setMemberships([]); setLoading(false); return; }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage("Owner workspace configuration is not available yet."); setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase.from("business_members")
      .select("role, business:businesses(id, name, slug, status)")
      .eq("user_id", currentUser.id);
    if (error) { setMessage("We could not load your business access. Please try again later."); setMemberships([]); }
    else { setMessage(""); setMemberships((data ?? []) as unknown as Membership[]); }
    setLoading(false);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      void loadMemberships(currentUser);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      void loadMemberships(currentUser);
    });
    return () => subscription.unsubscribe();
  }, [loadMemberships]);

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setMemberships([]);
  }

  return (
    <main className="site-shell">
      <div className="demo-strip"><span className="demo-strip-dot" /> Business owner workspace · Early foundation <Link href="/">Customer discovery ↗</Link></div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="BizBridge home"><span className="brand-mark">B.</span><span>biz<span className="brand-strong">bridge</span></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation"><Link href="/">Explore</Link><Link href="/search">Search</Link><Link href="/#privacy">Trust & privacy</Link></nav>
        {user ? <button className="button button-secondary" onClick={signOut}>Sign out</button> : <button className="button button-primary" onClick={() => setAuthOpen(true)}>Owner sign in</button>}
      </header>
      <section className="directory-section">
        <div className="section-heading"><div><div className="eyebrow">BUSINESS CONTROL CENTRE</div><h1>Owner workspace</h1><p>Manage your published business presence from one private place.</p></div></div>
        {!user ? (
          <div className="empty-state"><span aria-hidden="true">⌂</span><h2>Sign in to access your business</h2><p>Your workspace is private. Only accounts with an authorized business membership can view business operations.</p><button className="button button-primary" onClick={() => setAuthOpen(true)}>Continue with email OTP</button></div>
        ) : loading ? (
          <div className="empty-state" role="status"><h2>Checking your access…</h2><p>Verifying your business membership.</p></div>
        ) : message ? (
          <div className="empty-state" role="alert"><h2>Workspace temporarily unavailable</h2><p>{message}</p></div>
        ) : memberships.length === 0 ? (
          <div className="empty-state"><span aria-hidden="true">◇</span><h2>No business workspace linked yet</h2><p>This account does not currently have an owner, manager or staff membership. A business must be reviewed and linked by the authorized onboarding process.</p><Link className="button button-secondary" href="/">Explore BizBridge</Link></div>
        ) : (
          <>
            <div className="results-toolbar"><b>{memberships.length} business workspace{memberships.length === 1 ? "" : "s"}</b><span className="sort-label">Private membership data</span></div>
            <div className="business-list">
              {memberships.filter((membership) => membership.business).map((membership) => {
                const business = membership.business!;
                return <article className="business-card" key={business.id}>
                  <div className="business-avatar mint">{business.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>
                  <div className="business-main">
                    <div className="business-title-row"><div className="business-title-wrap"><p className="business-category">{membership.role}</p><h2>{business.name}</h2></div><span className="demo-badge">{business.status.toUpperCase()}</span></div>
                    <p className="business-description">Your account has {membership.role} access to this business.</p>
                    <div className="business-tags"><span className="service-tag">Authorized membership</span><span className="service-tag">Contact privacy protected</span></div>
                  </div>
                </article>;
              })}
            </div>
            <div className="privacy-note" style={{ marginTop: 28 }}><strong>Workspace features are being connected</strong><p>Business editing, service management, locations, enquiry replies and team permissions will be enabled only after their secure workflows and database policies are ready.</p></div>
          </>
        )}
      </section>
      <footer className="site-footer"><div className="footer-bottom"><span>© 2026 BizBridge · Preview</span><Link href="/#privacy">Privacy promise</Link></div></footer>
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} onAuthenticated={(nextUser) => { setUser(nextUser); setAuthOpen(false); void loadMemberships(nextUser); }} />}
    </main>
  );
}
