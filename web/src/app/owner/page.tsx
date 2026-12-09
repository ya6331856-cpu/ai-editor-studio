"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import AuthDialog from "@/components/auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type OwnerBusiness = { id: string; name: string; slug: string; status: string };
type Membership = { role: "owner" | "manager" | "staff"; business: OwnerBusiness | null };
type BusinessApplication = { id: string; business_name: string; status: "pending" | "reviewing" | "approved" | "rejected"; created_at: string };
type OwnerEnquiry = { id: string; business_id: string; message: string; status: string; created_at: string; business: { name: string } | null };

export default function OwnerDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [applications, setApplications] = useState<BusinessApplication[]>([]);
  const [enquiries, setEnquiries] = useState<OwnerEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadMemberships = useCallback(async (currentUser: User | null) => {
    if (!currentUser) { setMemberships([]); setApplications([]); setEnquiries([]); setLoading(false); return; }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage("Owner workspace configuration is not available yet."); setLoading(false); return; }
    setLoading(true);
    const [membershipResult, applicationResult] = await Promise.all([
      supabase.from("business_members")
        .select("role, business:businesses(id, name, slug, status)")
        .eq("user_id", currentUser.id),
      supabase.from("business_applications")
        .select("id, business_name, status, created_at")
        .eq("owner_user_id", currentUser.id)
        .order("created_at", { ascending: false }),
    ]);
    if (membershipResult.error || applicationResult.error) {
      setMessage("We could not load all of your business workspace data. Please try again later.");
      setMemberships([]);
      setApplications([]);
      setEnquiries([]);
    } else {
      const nextMemberships = (membershipResult.data ?? []) as unknown as Membership[];
      const managedBusinessIds = nextMemberships
        .filter((membership) => membership.role === "owner" || membership.role === "manager")
        .map((membership) => membership.business?.id)
        .filter((id): id is string => Boolean(id));
      const enquiryResult = managedBusinessIds.length
        ? await supabase.from("enquiries")
            .select("id, business_id, message, status, created_at, business:businesses(name)")
            .in("business_id", managedBusinessIds)
            .order("created_at", { ascending: false })
            .limit(50)
        : { data: [], error: null };

      setMessage(enquiryResult.error ? "Business access loaded, but enquiries could not be retrieved." : "");
      setMemberships(nextMemberships);
      setApplications((applicationResult.data ?? []) as BusinessApplication[]);
      setEnquiries((enquiryResult.data ?? []) as unknown as OwnerEnquiry[]);
    }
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
    setApplications([]);
    setEnquiries([]);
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
        ) : memberships.length === 0 && applications.length === 0 ? (
          <div className="empty-state"><span aria-hidden="true">◇</span><h2>No business workspace linked yet</h2><p>This account does not currently have an owner, manager or staff membership. A business must be reviewed and linked by the authorized onboarding process.</p><Link className="button button-secondary" href="/">Explore BizBridge</Link></div>
        ) : (
          <>
            {applications.length > 0 && <section aria-labelledby="applications-title">
              <div className="results-toolbar"><b id="applications-title">{applications.length} business application{applications.length === 1 ? "" : "s"}</b><span className="sort-label">Private application status</span></div>
              <div className="business-list">
                {applications.map((application) => <article className="business-card" key={application.id}>
                  <div className="business-avatar mint">B.</div>
                  <div className="business-main">
                    <div className="business-title-row"><div className="business-title-wrap"><p className="business-category">Business application</p><h2>{application.business_name}</h2></div><span className="demo-badge">{application.status.toUpperCase()}</span></div>
                    <p className="business-description">Submitted {new Date(application.created_at).toLocaleDateString()}. Your listing remains private until the review process is complete.</p>
                  </div>
                </article>)}
              </div>
            </section>}
            {enquiries.length > 0 && <section aria-labelledby="enquiries-title" style={{ marginTop: 32 }}>
              <div className="results-toolbar"><b id="enquiries-title">Recent customer enquiries</b><span className="sort-label">Latest 50 · Owner/manager access</span></div>
              <div className="business-list">
                {enquiries.map((enquiry) => <article className="business-card" key={enquiry.id}>
                  <div className="business-avatar blue">↗</div>
                  <div className="business-main">
                    <div className="business-title-row"><div className="business-title-wrap"><p className="business-category">{enquiry.business?.name ?? "Your business"}</p><h3>{enquiry.status.toUpperCase()}</h3></div><span className="sort-label">{new Date(enquiry.created_at).toLocaleDateString()}</span></div>
                    <p className="business-description">{enquiry.message}</p>
                    <p className="sort-label">No customer phone number or email is shown here.</p>
                  </div>
                </article>)}
              </div>
            </section>}
            {memberships.length > 0 && <section aria-labelledby="workspaces-title">
            <div className="results-toolbar"><b id="workspaces-title">{memberships.length} business workspace{memberships.length === 1 ? "" : "s"}</b><span className="sort-label">Private membership data</span></div>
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
            </section>}
            <div className="privacy-note" style={{ marginTop: 28 }}><strong>Workspace features are being connected</strong><p>Business editing, service management, locations, enquiry replies and team permissions will be enabled only after their secure workflows and database policies are ready. This first view is read-only.</p></div>
          </>
        )}
      </section>
      <footer className="site-footer"><div className="footer-bottom"><span>© 2026 BizBridge · Preview</span><Link href="/#privacy">Privacy promise</Link></div></footer>
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} onAuthenticated={(nextUser) => { setUser(nextUser); setAuthOpen(false); void loadMemberships(nextUser); }} />}
    </main>
  );
}
