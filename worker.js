export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const country = request.cf?.country;
    const isPakistan = country === "PK";

    const path = url.pathname;
    const isHome = path === "/" || path === "/index.html";
    const isCardis = path === "/cardis.html";

    // Desktop (Windows / Mac / Linux PC) detect karna
    const ua = request.headers.get("user-agent") || "";
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(ua);
    const isDesktop = !isMobile;

    // Meta ad (Instagram / Facebook) click detect karna
    const referer = request.headers.get("referer") || "";
    const utmSource = (url.searchParams.get("utm_source") || "").toLowerCase();
    const fromMetaAd =
      url.searchParams.has("fbclid") ||
      /(instagram\.com|facebook\.com|fb\.me|fb\.com)/i.test(referer) ||
      ["fb", "ig", "instagram", "facebook", "meta"].includes(utmSource);

    // Asset serve helper (query string preserve karta hai)
    const serve = (pathname) => {
      const target = new URL(pathname, request.url);
      target.search = url.search;
      return env.ASSETS.fetch(new Request(target, request));
    };

    // ---------- DESKTOP RULES ----------
    // Desktop + Meta ad click + Pakistan IP -> cardis.html
    // Warna (koi bhi IP, direct ya ad click) -> index.html
    if (isDesktop) {
      if (isPakistan && fromMetaAd && (isHome || isCardis)) {
        return serve("/cardis.html");
      }
      if (isHome || isCardis) return serve("/index.html");
      return env.ASSETS.fetch(request);
    }

    // ---------- MOBILE / TABLET (purana code, waise hi) ----------
    // Pakistan visitors: homepage serves cardis.html
    if (isPakistan && isHome) {
      const target = new URL("/cardis.html", request.url);
      return env.ASSETS.fetch(new Request(target, request));
    }

    // Non-Pakistan visitors: block direct cardis.html access
    if (!isPakistan && isCardis) {
      const target = new URL("/index.html", request.url);
      return env.ASSETS.fetch(new Request(target, request));
    }

    return env.ASSETS.fetch(request);
  },
};
