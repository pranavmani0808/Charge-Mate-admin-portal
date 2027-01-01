/** The driver app, where station pages live. */
export const DRIVER_SITE = (
  import.meta.env["VITE_DRIVER_SITE_URL"] || "https://charge-mate-three.vercel.app"
).replace(/\/$/, "");

export const OWNER_SITE = (
  import.meta.env["VITE_OWNER_SITE_URL"] || "https://charge-mate-owner-ddje.vercel.app"
).replace(/\/$/, "");

export const stationUrl = (id: string) => `${DRIVER_SITE}/station/${encodeURIComponent(id)}`;

export const pageMeta = (title: string, description: string) => ({
  meta: [
    { title: `${title} — ChargeMate` },
    { name: "description", content: description },
    // Staff pages: keep them out of search results
    { name: "robots", content: "noindex" },
  ],
});

export const brandLabel = (brand: string) =>
  /unknown/i.test(brand) ? "Operator not listed" : brand.replace(/ \((India|IN)\)$/, "");
