
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const country = request.cf?.country;
    const isPakistan = country === "PK";

    let requestedPath = url.pathname.toLowerCase();
    let targetPath;

    // 1. Homepage routing
    if (requestedPath === "/" || requestedPath === "/index.html") {
      targetPath = isPakistan
        ? "/cardis.html"
        : "/index.html";
    }

    // 2. Cardis direct URL protection
    else if (
      requestedPath === "/cardis" ||
      requestedPath === "/cardis.html"
    ) {
      targetPath = isPakistan
        ? "/cardis.html"
        : "/index.html";
    }

    // 3. Other files remain accessible normally
    else {
      targetPath = url.pathname;
    }

    // 4. Serve the selected HTML without changing browser URL
    const targetURL = new URL(request.url);
    targetURL.pathname = targetPath;

    const assetRequest = new Request(targetURL, request);
    const response = await env.ASSETS.fetch(assetRequest);

    // 5. Prevent browser caching of country-dependent responses
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store, no-cache, must-revalidate");

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
