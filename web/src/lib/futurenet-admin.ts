import "server-only";

import { createClient } from "@/lib/supabase/server";

export async function getFutureNetAdmin() {
  const allowedEmails = new Set(
    (process.env.FUTURENET_ADMIN_EMAILS ?? "")
      .split(",")
      .map(email => email.trim().toLowerCase())
      .filter(Boolean),
  );

  if (allowedEmails.size === 0) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    const user = data.user;
    const email = user?.email?.trim().toLowerCase();

    if (error || !user || !email || !user.email_confirmed_at || !allowedEmails.has(email)) {
      return null;
    }

    return { id: user.id, email };
  } catch {
    return null;
  }
}
