"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = { reportId: string; status: string; resolutionNote: string };

export default function ReportReviewControls({ reportId, status, resolutionNote }: Props) {
  const router = useRouter();
  const [note, setNote] = useState(resolutionNote);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function review(action: "reviewed" | "dismissed") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/reports/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, action, note }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(typeof result.error === "string" ? result.error : "Action could not be saved.");
        return;
      }
      setMessage(action === "reviewed" ? "Report marked as reviewed." : "Report dismissed.");
      router.refresh();
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-report-review">
      <label>
        Internal review note
        <textarea value={note} maxLength={2000} onChange={event => setNote(event.target.value)} rows={3} />
      </label>
      <div className="admin-report-review-actions">
        <button type="button" disabled={busy || status === "reviewed"} onClick={() => void review("reviewed")}>
          {busy ? "Saving…" : "Mark reviewed"}
        </button>
        <button type="button" disabled={busy || status === "dismissed"} onClick={() => void review("dismissed")}>
          {busy ? "Saving…" : "Dismiss report"}
        </button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      <small>These actions update the report and write an admin audit record. They do not ban users or delete content.</small>
    </div>
  );
}
