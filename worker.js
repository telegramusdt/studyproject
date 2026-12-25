// ===== Settings =====
const SAFE_PAGE = "/";              // index page (NOTE: "/index.html" mat likhna, Cloudflare usay 308 se "/" par bhejta hai -> redirect loop)
const OFFER_PAGE = "/cardis.html";  // cardis page
const STICKY_MINUTES = 30;          // Pakistan desktop ad-click ke baad cardis kitni der stick rahe (0 = off)

// Meta / crawler user-agents
// NOTE: "Instagram" token jaan bujh kar nahi hai, kyunki Instagram in-app browser ke UA me bhi "Instagram" hota hai
const BOT_UA =
  /facebookexternalhit|facebookcatalog|facebot|facebookbot|facebookplatform|meta-externalagent|meta-externalfetcher|meta-webindexer|meta-externalads|whatsapp\/|bot\/|crawler|spider|slurp|headlesschrome|phantomjs|python|curl\/|wget\/|scrapy|okhttp|go-http-client|node-fetch|axios\//i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const isHome = path === "/" || path === "/index.html" || path === "/index";
    const isCardis = path === "/cardis.html" || path === "/cardis" || path === "/cardis/";

    const isPakistan = request.cf?.country === "PK";
    const ua = request.headers.get("user-agent") || "";

    // ---- Bot detection (Meta AS32934 + UA + Cloudflare verified bots) ----
    const asn = request.cf?.asn;
    const asOrg = (request.cf?.asOrganization || "").toLowerCase();
    const isBot =
      BOT_UA.test(ua) ||
      asn === 32934 ||
      asOrg.includes("facebook") ||
      asOrg.includes("meta platforms") ||
      asOrg.includes("instagram") ||
      request.cf?.botManagement?.verifiedBot === true;

    // Internal asset fetch (query string preserve karta hai + cache no-store)
    const serve = async (pathname, setAdCookie = false) => {
      const target = new URL(pathname, request.url);
      target.search = url.search;
      const res = await env.ASSETS.fetch(new Request(target, request));
      const headers = new Headers(res.headers);
      if (setAdCookie) {
        headers.append(
          "Set-Cookie",
          `_ad=1; Path=/; Max-Age=${STICKY_MINUTES * 60}; HttpOnly; Secure; SameSite=Lax`
        );
      }
      headers.set("Cache-Control", "private, no-store");
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers,
      });
    };

    // wantOffer = false -> index | wantOffer = true -> cardis
    // "/index.html" ko kabhi internally fetch nahi karte (warna 308 -> "/" -> loop)
    const resolve = (wantOffer) => {
      if (wantOffer) {
        if (isCardis) return env.ASSETS.fetch(request); // /cardis(.html) assets khud handle karta hai
        return serve(OFFER_PAGE, true);
      }
      if (isHome) return env.ASSETS.fetch(request); // "/" khud index.html deta hai
      return serve(SAFE_PAGE); // /cardis ya /cardis.html -> "/" (index)
    };

    // 1) BOTS (Meta ad review, link preview, crawlers) -> hamesha index
    if (isBot) {
      if (isHome || isCardis) return resolve(false);
      return env.ASSETS.fetch(request);
    }

    // 2) REAL USERS
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(ua);
    const isDesktop = !isMobile;

    // Meta ad click detection
    const referer = request.headers.get("referer") || "";
    const utmSource = (url.searchParams.get("utm_source") || "").toLowerCase();
    const fromMetaAd =
      url.searchParams.has("fbclid") ||
      /(instagram\.com|facebook\.com|fb\.me|fb\.com)/i.test(referer) ||
      ["fb", "ig", "instagram", "facebook", "meta"].includes(utmSource);
    const hasAdCookie =
      STICKY_MINUTES > 0 && /(?:^|;\s*)_ad=1/.test(request.headers.get("cookie") || "");

    // Desktop: Pakistan + ad click -> cardis; baqi sab (Pakistan direct / non-PK kuch bhi) -> index
    if (isDesktop) {
      if (isHome || isCardis) {
        return resolve(isPakistan && (fromMetaAd || hasAdCookie));
      }
      return env.ASSETS.fetch(request);
    }

    // Mobile / tablet (purana behavior)
    if (isPakistan) {
      if (isHome || isCardis) return resolve(true);
      return env.ASSETS.fetch(request);
    }
    if (isCardis) return resolve(false);
    return env.ASSETS.fetch(request);
  },
};
