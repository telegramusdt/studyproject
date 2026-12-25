
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const country = request.cf?.country;
    const isPakistan = country === "PK";

    // Pakistan visitors: homepage serves cardis.html
    if (
      isPakistan &&
      (url.pathname === "/" || url.pathname === "/index.html")
    ) {
      const target = new URL("/cardis.html", request.url);
      return env.ASSETS.fetch(new Request(target, request));
    }

    // Non-Pakistan visitors: block direct cardis.html access
    if (!isPakistan && url.pathname === "/cardis.html") {
      const target = new URL("/index.html", request.url);
      return env.ASSETS.fetch(new Request(target, request));
    }

    return env.ASSETS.fetch(request);
  },
};
