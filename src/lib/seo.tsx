import type { Metadata } from "next";
import { AUTHOR, PRIME_STEP, SITE_NAME, SITE_URL } from "./site";

const CARD = [{ url: "/opengraph-image", width: 1200, height: 630, alt: "CodeCitadel, the online classroom of The Prime Step in Indore" }];

/** Everything a public page tells Google and WhatsApp about itself. `path` is the one address it should be known by; `ownCard` means the folder has its own opengraph-image. */
export const seo = ({ path, title, description, type = "website", plain, ownCard, index = true }: { path: string; title: string; description: string; type?: "website" | "article"; plain?: boolean; ownCard?: boolean; index?: boolean }): Metadata => ({
  title: plain ? { absolute: title } : title, description, alternates: { canonical: path },
  openGraph: { type, siteName: SITE_NAME, locale: "en_IN", title, description, url: path, ...(!ownCard && { images: CARD }) }, twitter: { card: "summary_large_image", title, description, ...(!ownCard && { images: CARD }) },
  ...(!index && { robots: { index: false, follow: true } }),
});

export const ORG = { "@type": "EducationalOrganization", "@id": `${SITE_URL}/#org`, name: "The Prime Step", url: PRIME_STEP, address: { "@type": "PostalAddress", addressLocality: "Indore", addressRegion: "Madhya Pradesh", addressCountry: "IN" } };
export const PERSON = { "@type": "Person", "@id": `${SITE_URL}/#author`, name: AUTHOR.name, alternateName: AUTHOR.alternateName, url: AUTHOR.url, jobTitle: "Teacher and software developer", worksFor: { "@id": `${SITE_URL}/#org` }, sameAs: ["https://github.com/satyamranatc"] };
export const crumbs = (trail: [name: string, path: string][]) => ({ "@type": "BreadcrumbList", itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path === "/" ? "" : path}` })) });

export const JsonLd = ({ graph }: { graph: object[] }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />
);
