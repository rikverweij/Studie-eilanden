// "Bordje bij de deur" voor zoekmachines: alles mag bekeken worden, en hier ligt de sitemap.
// Next.js maakt hier /robots.txt van.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
