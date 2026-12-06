import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeInternalPath } from "@/lib/supabase/redirect";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const safeNext = getSafeInternalPath(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(new URL("/auth/error", request.url));
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(new URL("/auth/error", request.url));
    }
  } catch {
    return NextResponse.redirect(new URL("/auth/error", request.url));
  }

  const destination = new URL(safeNext, request.url);
  if (safeNext === "/auth/reset-password") {
    destination.searchParams.set("recovery", "1");
  }
  return NextResponse.redirect(destination);
}
