
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const country = request.cf?.country;
    const isPakistan = country === "PK";

    let targetPath = url.pathname.toLowerCase();

    // Homepage
    if (targetPath === "/") {
      targetPath = isPakistan ? "/cardis.html" : "/index.html";
    }

    // Direct cardis access
    else if (targetPath === "/cardis" || targetPath === "/cardis.html") {
      targetPath = isPakistan ? "/cardis.html" : "/index.html";
    }

    // Other paths remain unchanged

    const targetURL = new URL(url);
    targetURL.pathname = targetPath;

    const response = await env.ASSETS.fetch(
      new Request(targetURL.toString(), request)
    );

    return response;
  }
};
