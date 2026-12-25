
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const country = request.cf?.country;

    if (
      country === "PK" &&
      (url.pathname === "/" || url.pathname === "/index.html")
    ) {
      const cardisURL = new URL("/cardis.html", request.url);
      return env.ASSETS.fetch(new Request(cardisURL, request));
    }

    return env.ASSETS.fetch(request);
  },
};
