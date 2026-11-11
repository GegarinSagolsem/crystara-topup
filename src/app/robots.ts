import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

// The admin lives at a secret ADMIN_PATH — deliberately NOT listed here, since
// robots.txt is public and naming it would reveal it.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
