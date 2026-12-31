import { headers } from "next/headers";
import { LandingPageClient } from "@/components/LandingPageClient";
import { PharmacyPausedView } from "@/components/PharmacyPausedView";
import { ShopPortalView } from "@/components/ShopPortalView";
import { getShopByCustomDomain, listMedicines } from "@/lib/db";
import { getShopDisplayStatus, getShopPublicUrl } from "@/lib/defaults";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Custom Domain Support (e.g. sharmamedical.in -> points to this server)
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "")
    .split(":")[0]
    .toLowerCase();
  const rootDomain = (
    process.env.NEXT_PUBLIC_ROOT_DOMAIN || "medverify.in"
  ).toLowerCase();
  const isCustomHost =
    Boolean(host) &&
    host !== "localhost" &&
    host !== "127.0.0.1" &&
    host !== rootDomain &&
    host !== `www.${rootDomain}` &&
    !host.endsWith(`.${rootDomain}`) &&
    !host.endsWith(".vercel.app") &&
    !host.endsWith(".netlify.app") &&
    !host.endsWith(".netlify.live");

  if (isCustomHost) {
    try {
      const customShop = await getShopByCustomDomain(host);
      if (customShop) {
        const status = getShopDisplayStatus(customShop);
        if (status === "paused") {
          return <PharmacyPausedView shop={customShop} mode="paused" />;
        }
        if (status === "pending") {
          return <PharmacyPausedView shop={customShop} mode="pending" />;
        }
        const medicines = await listMedicines(customShop.id, { limit: 2000 });
        const customLiveUrl = getShopPublicUrl(
          customShop.slug,
          customShop.custom_domain
        );
        return (
          <ShopPortalView
            shop={customShop}
            initialMedicines={medicines}
            liveUrl={customLiveUrl}
            displayUrl={customLiveUrl.replace(/^https?:\/\//, "")}
          />
        );
      }
    } catch (err) {
      console.error("Custom domain lookup failed:", err);
    }
  }

  return <LandingPageClient />;
}
