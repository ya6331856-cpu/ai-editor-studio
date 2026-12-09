import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function createRequestClient(accessToken: string): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}

async function requirePlatformAdmin(request: NextRequest): Promise<
  | { client: SupabaseClient; user: User }
  | { response: NextResponse }
> {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!accessToken) {
    return { response: json({ error: "Sign in to continue." }, 401) };
  }

  const client = createRequestClient(accessToken);
  if (!client) {
    return { response: json({ error: "Admin service is not configured." }, 503) };
  }

  const { data, error } = await client.auth.getUser(accessToken);
  if (error || !data.user) {
    return { response: json({ error: "Your session is invalid or expired. Please sign in again." }, 401) };
  }

  if (data.user.app_metadata?.platform_role !== "admin") {
    return { response: json({ error: "This account is not authorised for the admin dashboard." }, 403) };
  }

  return { client, user: data.user };
}

export async function GET(request: NextRequest) {
  const access = await requirePlatformAdmin(request);
  if ("response" in access) return access.response;

  const { data, error } = await access.client
    .from("business_applications")
    .select(
      "id, business_name, description, area, city, state, postal_code, status, created_at, category:categories!business_applications_category_id_fkey(name)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return json({ error: "Could not load business applications." }, 500);
  }

  return json({ applications: data ?? [] });
}

export async function POST(request: NextRequest) {
  const access = await requirePlatformAdmin(request);
  if ("response" in access) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  if (!body || typeof body !== "object") {
    return json({ error: "Invalid request body." }, 400);
  }

  const payload = body as { applicationId?: unknown; decision?: unknown };
  if (
    typeof payload.applicationId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.applicationId) ||
    (payload.decision !== "approve" && payload.decision !== "reject")
  ) {
    return json({ error: "Choose a valid application and review action." }, 400);
  }

  const { data, error } = await access.client.rpc("review_business_application", {
    p_application_id: payload.applicationId,
    p_decision: payload.decision,
  });

  if (error) {
    const message =
      error.code === "P0002"
        ? "This application could not be found."
        : error.code === "22000"
          ? "This application has already been reviewed."
          : "The review could not be completed. Please refresh and try again.";
    return json({ error: message }, error.code === "42501" ? 403 : 400);
  }

  return json({
    success: true,
    decision: payload.decision,
    businessId: data ?? null,
  });
}
