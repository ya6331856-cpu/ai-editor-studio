"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import AuthDialog from "@/components/auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Application = {
  id: string;
  business_name: string;
  description: string;
  area: string;
  city: string;
  state: string;
  postal_code: string;
  status: "pending" | "reviewing" | "approved" | "rejected";
  created_at: string;
  category: { name: string } | null;
};

type ReviewDecision = "approve" | "reject";

export default function AdminDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "reviewed">("pending");

  const loadApplications = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured. Please check the app environment variables.");
      setLoading(false);
      return;
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (sessionError || !session) {
      setUser(null);
      setLoading(false);
      setAuthOpen(true);
      return;
    }

    setUser(session.user);
    const response = await fetch("/api/admin/applications", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      setApplications([]);
      setError(result.error ?? "Admin access could not be verified.");
      setLoading(false);
      return;
    }

    setError("");
    setApplications(result.applications ?? []);
    setSelectedId((current) =>
      current && (result.applications ?? []).some((item: Application) => item.id === current)
        ? current
        : (result.applications?.[0]?.id ?? null)
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  async function reviewApplication(applicationId: string, decision: ReviewDecision) {
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase?.auth.getSession() ?? { data: { session: null } };
    const session = data.session;
    if (!session) {
      setAuthOpen(true);
      return;
    }

    const actionLabel = decision === "approve" ? "approve" : "reject";
    if (!window.confirm(`Are you sure you want to ${actionLabel} this business application?`)) return;

    setBusyId(applicationId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ applicationId, decision }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error ?? "The review could not be completed.");
        return;
      }

      setNotice(
        decision === "approve"
          ? "Business approved and published. Owner access has been created."
          : "Business application rejected."
      );
      await loadApplications();
    } catch {
      setError("A connection issue stopped the review. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  const visibleApplications = applications.filter((application) => {
    if (filter === "pending") return application.status === "pending" || application.status === "reviewing";
    if (filter === "reviewed") return application.status === "approved" || application.status === "rejected";
    return true;
  });
  const selected = applications.find((application) => application.id === selectedId) ?? null;
  const pendingCount = applications.filter((item) => item.status === "pending" || item.status === "reviewing").length;
  const approvedCount = applications.filter((item) => item.status === "approved").length;

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <a className="admin-brand" href="/">B<span>.</span> BizBridge <small>ADMIN</small></a>
        <div className="admin-top-actions">
          <a href="/">← Back to directory</a>
          {user && <button type="button" onClick={async () => { await getSupabaseBrowserClient()?.auth.signOut(); setUser(null); setApplications([]); setAuthOpen(true); }}>Sign out</button>}
        </div>
      </header>

      <section className="admin-intro">
        <div>
          <div className="admin-eyebrow">PLATFORM CONTROL CENTRE</div>
          <h1>Business applications</h1>
          <p>Review new listings before they become visible to customers.</p>
        </div>
        <button className="admin-refresh" type="button" onClick={() => { setLoading(true); void loadApplications(); }}>↻ Refresh</button>
      </section>

      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert-success" role="status">{notice}</div>}

      <section className="admin-stats" aria-label="Application overview">
        <article><span>Awaiting review</span><strong>{pendingCount}</strong><small>Pending or in review</small></article>
        <article><span>Approved</span><strong>{approvedCount}</strong><small>Published businesses</small></article>
        <article><span>Total applications</span><strong>{applications.length}</strong><small>Latest 100 applications</small></article>
      </section>

      <section className="admin-workspace">
        <div className="admin-list-panel">
          <div className="admin-list-heading">
            <div><h2>Review queue</h2><p>Select an application to inspect it.</p></div>
            <span>{visibleApplications.length} shown</span>
          </div>
          <div className="admin-filter-row" role="group" aria-label="Filter applications">
            <button type="button" className={filter === "pending" ? "active" : ""} onClick={() => setFilter("pending")}>Needs review</button>
            <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All</button>
            <button type="button" className={filter === "reviewed" ? "active" : ""} onClick={() => setFilter("reviewed")}>Reviewed</button>
          </div>
          {loading ? (
            <div className="admin-empty">Loading applications…</div>
          ) : visibleApplications.length === 0 ? (
            <div className="admin-empty"><span>✓</span><b>Nothing to review</b><p>New business applications will appear here.</p></div>
          ) : (
            <div className="admin-application-list">
              {visibleApplications.map((application) => (
                <button
                  type="button"
                  key={application.id}
                  className={selectedId === application.id ? "admin-application selected" : "admin-application"}
                  onClick={() => setSelectedId(application.id)}
                >
                  <span className="admin-app-icon">B.</span>
                  <span className="admin-app-copy">
                    <strong>{application.business_name}</strong>
                    <small>{application.category?.name ?? "Uncategorised"} · {application.area}, {application.city}</small>
                    <small>Submitted {new Date(application.created_at).toLocaleDateString("en-IN")}</small>
                  </span>
                  <span className={`admin-status status-${application.status}`}>{application.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="admin-detail-panel">
          {selected ? (
            <>
              <div className="admin-detail-head">
                <div><div className="admin-eyebrow">APPLICATION DETAILS</div><h2>{selected.business_name}</h2><p>{selected.category?.name ?? "Uncategorised"} · Submitted {new Date(selected.created_at).toLocaleString("en-IN")}</p></div>
                <span className={`admin-status status-${selected.status}`}>{selected.status}</span>
              </div>
              <div className="admin-detail-grid">
                <div><span>Locality</span><strong>{selected.area}</strong></div>
                <div><span>City</span><strong>{selected.city}</strong></div>
                <div><span>State</span><strong>{selected.state}</strong></div>
                <div><span>PIN code</span><strong>{selected.postal_code}</strong></div>
              </div>
              <div className="admin-description"><span>Business description</span><p>{selected.description}</p></div>
              {(selected.status === "pending" || selected.status === "reviewing") ? (
                <div className="admin-review-actions">
                  <p>Approving will publish this business profile, add its submitted location and give the applicant owner access. These changes happen together.</p>
                  <div>
                    <button type="button" className="admin-reject" disabled={busyId === selected.id} onClick={() => void reviewApplication(selected.id, "reject")}>{busyId === selected.id ? "Working…" : "Reject application"}</button>
                    <button type="button" className="admin-approve" disabled={busyId === selected.id} onClick={() => void reviewApplication(selected.id, "approve")}>{busyId === selected.id ? "Working…" : "Approve & publish"}</button>
                  </div>
                </div>
              ) : (
                <div className="admin-reviewed-note">This application has already been reviewed. Its status is <b>{selected.status}</b>.</div>
              )}
            </>
          ) : (
            <div className="admin-empty admin-detail-empty"><span>⌕</span><b>Select an application</b><p>Application details will appear here.</p></div>
          )}
        </div>
      </section>

      <footer className="admin-footer">BizBridge Admin · Access is verified on the server for every request.</footer>
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} onAuthenticated={(authenticatedUser) => { setUser(authenticatedUser); setAuthOpen(false); setLoading(true); void loadApplications(); }} />}
    </main>
  );
}
