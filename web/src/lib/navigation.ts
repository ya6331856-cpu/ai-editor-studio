export const navigation = [
  { label: "Home", icon: "⌂", href: "/" },
  { label: "Explore", icon: "⌕", href: "#explore" },
  { label: "Create", icon: "+", href: "#create" },
  { label: "Messages", icon: "✉", href: "#messages" },
  { label: "Profile", icon: "◉", href: "#profile" },
] as const;

export function formatCount(value: number): string {
  if (value < 1_000) return String(value);
  if (value < 1_000_000) return `${(value / 1_000).toFixed(value < 10_000 ? 1 : 0)}K`;
  return `${(value / 1_000_000).toFixed(value < 10_000_000 ? 1 : 0)}M`;
}
