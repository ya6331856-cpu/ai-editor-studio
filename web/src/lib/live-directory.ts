import type { SupabaseClient } from "@supabase/supabase-js";
import type { Business } from "@/lib/directory";

type LiveBusinessRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category?: { name?: string | null } | null;
  business_locations?: Array<{
    area?: string | null;
    city?: string | null;
    state?: string | null;
    is_primary?: boolean | null;
  }> | null;
  business_services?: Array<{
    services?: { name?: string | null } | null;
  }> | null;
};

function displayCategory(value: string): string {
  const normalized = value.toLowerCase();
  if (normalized.includes("home")) return "Home services";
  if (normalized.includes("professional")) return "Professional";
  if (normalized.includes("food")) return "Food";
  if (normalized.includes("health")) return "Health";
  if (normalized.includes("education")) return "Education";
  if (normalized.includes("retail")) return "Retail";
  if (normalized.includes("automotive")) return "Automotive";
  return value;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function toneFor(category: string): string {
  if (category === "Health") return "blue";
  if (category === "Education" || category === "Professional") return "lavender";
  if (category === "Retail" || category === "Food") return "peach";
  return "mint";
}

/**
 * Loads only published, active businesses. Supabase RLS remains the security
 * boundary; this query does not request private contacts or customer data.
 */
export async function fetchPublishedBusinesses(
  supabase: SupabaseClient | null,
): Promise<Business[] | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("businesses")
    .select(
      "id, slug, name, description, category:categories(name), business_locations(area, city, state, is_primary), business_services(services(name))",
    )
    .eq("status", "published")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error || !data) return null;

  return (data as unknown as LiveBusinessRow[]).map((row) => {
    const categoryName = displayCategory(row.category?.name ?? "Local business");
    const location = (row.business_locations ?? []).find((item) => item.is_primary)
      ?? row.business_locations?.[0];
    const area = [location?.area, location?.city, location?.state]
      .filter(Boolean)
      .join(", ");
    const services = (row.business_services ?? [])
      .map((item) => item.services?.name)
      .filter((name): name is string => Boolean(name))
      .slice(0, 4);

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: categoryName,
      description: row.description ?? "Business profile details will be updated soon.",
      area: area || "Location not provided",
      distance: "",
      rating: 0,
      reviewCount: 0,
      services,
      verificationLabel: "Not yet verified",
      initials: initials(row.name),
      tone: toneFor(categoryName),
      open: false,
      isDemo: false,
    };
  });
}
