export type Business = {
  id: string;
  slug?: string;
  name: string;
  category: string;
  description: string;
  area: string;
  distance: string;
  rating: number;
  reviewCount: number;
  services: string[];
  verificationLabel: string;
  initials: string;
  tone: string;
  open: boolean;
  isDemo?: boolean;
};

export const categoryFilters = [
  "All",
  "Home services",
  "Health",
  "Education",
  "Retail",
  "Professional",
  "Automotive",
  "Food",
] as const;

export const businesses: Business[] = [
  {
    id: "demo-electric",
    name: "Aman Electrical Services",
    category: "Home services",
    description: "Residential electrical repairs, fitting and maintenance for homes and small offices.",
    area: "Main Market, Bilariyaganj",
    distance: "0.8 km",
    rating: 4.8,
    reviewCount: 24,
    services: ["Wiring & repairs", "Fan installation", "Emergency visits"],
    verificationLabel: "Registration check · demo",
    initials: "AE",
    tone: "mint",
    open: true,
  },
  {
    id: "demo-clinic",
    name: "CityCare Health Centre",
    category: "Health",
    description: "A sample healthcare listing used to demonstrate profile details and appointment requests.",
    area: "Station Road, Bilariyaganj",
    distance: "1.2 km",
    rating: 4.7,
    reviewCount: 18,
    services: ["General consultation", "Appointments", "Health checks"],
    verificationLabel: "Credentials check · demo",
    initials: "CH",
    tone: "blue",
    open: true,
  },
  {
    id: "demo-coaching",
    name: "BrightPath Learning Studio",
    category: "Education",
    description: "A sample local learning centre profile with course and enquiry information.",
    area: "Civil Lines, Azamgarh",
    distance: "2.4 km",
    rating: 4.9,
    reviewCount: 31,
    services: ["School tuition", "English practice", "Computer basics"],
    verificationLabel: "Identity check · demo",
    initials: "BL",
    tone: "peach",
    open: true,
  },
  {
    id: "demo-auto",
    name: "Northside Auto Works",
    category: "Automotive",
    description: "A sample vehicle service listing with repair categories and customer enquiry options.",
    area: "Market Link Road, Bilariyaganj",
    distance: "1.7 km",
    rating: 4.6,
    reviewCount: 12,
    services: ["Two-wheeler repair", "Oil change", "Periodic service"],
    verificationLabel: "Business check · demo",
    initials: "NA",
    tone: "lavender",
    open: false,
  },
  {
    id: "demo-retail",
    name: "Everyday Home & Hardware",
    category: "Retail",
    description: "A sample neighbourhood retailer profile with product categories and store information.",
    area: "Main Market, Bilariyaganj",
    distance: "0.5 km",
    rating: 4.5,
    reviewCount: 16,
    services: ["Home essentials", "Hardware supplies", "Local pickup"],
    verificationLabel: "Identity check · demo",
    initials: "EH",
    tone: "gold",
    open: true,
  },
  {
    id: "demo-accounting",
    name: "ClearLedger Business Services",
    category: "Professional",
    description: "A sample professional-services listing for small-business accounting and documentation support.",
    area: "Azamgarh",
    distance: "3.1 km",
    rating: 4.8,
    reviewCount: 9,
    services: ["Bookkeeping", "Business setup guidance", "Tax documentation"],
    verificationLabel: "Professional check · demo",
    initials: "CL",
    tone: "mint",
    open: true,
  },
  {
    id: "demo-food",
    name: "The Corner Kitchen",
    category: "Food",
    description: "A sample food-business profile showing how customers may discover a local dining option.",
    area: "Station Road, Bilariyaganj",
    distance: "1.0 km",
    rating: 4.4,
    reviewCount: 22,
    services: ["Takeaway", "Family meals", "Pre-order"],
    verificationLabel: "Business check · demo",
    initials: "CK",
    tone: "peach",
    open: true,
  },
];

export function filterBusinesses(
  source: Business[],
  query: string,
  category: string,
  location = "",
): Business[] {
  const normalizedQuery = query.trim().toLowerCase();
  const locationTerms = location
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  return source.filter((business) => {
    const matchesCategory = category === "All" || business.category === category;
    const searchable = [
      business.name,
      business.category,
      business.description,
      business.area,
      ...business.services,
    ].join(" ").toLowerCase();
    const matchesQuery = !normalizedQuery || searchable.includes(normalizedQuery);
    const matchesLocation =
      locationTerms.length === 0 ||
      locationTerms.some((term) => business.area.toLowerCase().includes(term));
    return matchesCategory && matchesQuery && matchesLocation;
  });
}

export function mayShareCustomerDetails(input: {
  customerStartedRequest: boolean;
  explicitConsent: boolean;
  selectedBusinessId: string | null;
}): boolean {
  return Boolean(
    input.customerStartedRequest &&
    input.explicitConsent &&
    input.selectedBusinessId,
  );
}
