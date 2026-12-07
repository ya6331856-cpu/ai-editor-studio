import { NextRequest, NextResponse } from "next/server";
import { getFutureNetAdmin } from "@/lib/futurenet-admin";
import { createFutureNetAdminClient } from "@/lib/futurenet-admin-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const admin = await getFutureNetAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const reportId = typeof input.reportId === "string" ? input.reportId : "";
  const action = input.action;
  const note = typeof input.note === "string" ? input.note.trim() : "";

  if (!UUID_PATTERN.test(reportId)) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }
  if (action !== "reviewed" && action !== "dismissed") {
    return NextResponse.json({ error: "Unsupported moderation action." }, { status: 400 });
  }
  if (note.length > 2000) {
    return NextResponse.json({ error: "Note must be 2000 characters or fewer." }, { status: 400 });
  }

  const supabase = createFutureNetAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Admin database is not configured." }, { status: 503 });
  }

  const { error } = await supabase.rpc("admin_review_user_report", {
    p_report_id: reportId,
    p_admin_id: admin.id,
    p_action: action,
    p_note: note,
  });

  if (error) {
    return NextResponse.json({ error: "Report review could not be saved." }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
