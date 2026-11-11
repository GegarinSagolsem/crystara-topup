import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";
import { getActiveGames } from "@/lib/catalog";

// Rebuilt hourly so newly added games show up without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const games = await getActiveGames().catch(() => []);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    ...games.map((g) => ({ url: `${base}/g/${g.slug}`, changeFrequency: "daily" as const, priority: 0.9 })),
    { url: `${base}/track`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.3 },
    ...["terms", "privacy", "refunds"].map((k) => ({ url: `${base}/legal/${k}`, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
