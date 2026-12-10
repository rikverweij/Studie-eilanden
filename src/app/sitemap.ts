// Lijstje van de pagina's van de site, voor Google. Next.js maakt hier /sitemap.xml van.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { vakken } from "@/data/vakken";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    // één pagina per vak (/kwa, /ops, ...)
    ...vakken.map((v) => ({ url: `${SITE_URL}/${v.afkorting.toLowerCase()}`, changeFrequency: "weekly" as const, priority: 0.9 })),
  ];
}
