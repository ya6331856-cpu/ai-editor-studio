import Link from "next/link";
import { redirect } from "next/navigation";
import { createFutureNetAdminClient } from "@/lib/futurenet-admin-client";
import { getFutureNetAdmin } from "@/lib/futurenet-admin";
import ReportReviewControls from "./ReportReviewControls";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Moderation reports | FutureNet Social",
  robots: { index: false, follow: false },
};

type Report = {
  id: string;
  reporter_id: string;
  target_user_id: string | null;
  conversation_id: string | null;
  message_id: string | null;
  reason: string;
  details: string;
  status: "open" | "reviewed" | "dismissed";
  reviewed_by: string | null;
  reviewed_at: string | null;
  resolution_note: string;
  created_at: string;
};

export default async function AdminReportsPage() {
  const admin = await getFutureNetAdmin();
  if (!admin) redirect("/");

  const supabase = createFutureNetAdminClient();
  if (!supabase) {
    return (
      <main className="settings-page">
        <section className="settings-card">
          <p className="eyebrow">FUTURENET ADMIN</p>
          <h1>Moderation setup incomplete</h1>
          <p>Server environment mein SUPABASE_SERVICE_ROLE_KEY configure karna baaki hai. Is key ko kabhi NEXT_PUBLIC_ variable mein mat rakhna.</p>
          <Link href="/settings">Back to settings</Link>
        </section>
      </main>
    );
  }

  const { data, error } = await supabase
    .from("user_reports")
    .select("id,reporter_id,target_user_id,conversation_id,message_id,reason,details,status,reviewed_by,reviewed_at,resolution_note,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const reports = (data ?? []) as Report[];

  return (
    <main className="settings-page">
      <section className="settings-card">
        <p className="eyebrow">FUTURENET ADMIN · PRIVATE</p>
        <h1>Moderation reports</h1>
        <p>Signed in as {admin.email}. Showing the latest 100 reports. Review decisions are recorded in a server-only audit log.</p>
        {error ? <p role="alert">Reports load nahi ho sake. Database configuration check karo.</p> : null}
        {!error && reports.length === 0 ? <p>Abhi koi report submit nahi hui.</p> : null}
        <div className="admin-report-list">
          {reports.map(report => (
            <article className="admin-report-card" key={report.id}>
              <div className="admin-report-heading">
                <strong>{report.reason.replaceAll("_", " ")}</strong>
                <time dateTime={report.created_at}>{new Date(report.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
              </div>
              <p>{report.details || "No additional details provided."}</p>
              <p><strong>Status:</strong> {report.status.replaceAll("_", " ")}</p>
              <dl>
                <div><dt>Report ID</dt><dd>{report.id}</dd></div>
                <div><dt>Reporter</dt><dd>{report.reporter_id}</dd></div>
                {report.target_user_id ? <div><dt>Reported user</dt><dd>{report.target_user_id}</dd></div> : null}
                {report.conversation_id ? <div><dt>Conversation</dt><dd>{report.conversation_id}</dd></div> : null}
                {report.message_id ? <div><dt>Message</dt><dd>{report.message_id}</dd></div> : null}
                {report.reviewed_at ? <div><dt>Reviewed at</dt><dd>{new Date(report.reviewed_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</dd></div> : null}
              </dl>
              <ReportReviewControls reportId={report.id} status={report.status} resolutionNote={report.resolution_note ?? ""} />
            </article>
          ))}
        </div>
        <Link href="/settings">← Back to settings</Link>
      </section>
    </main>
  );
}
