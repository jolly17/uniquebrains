import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequestGet } from "../../functions/care/[milestone]/[resourceId].js";

const ID = "11111111-2222-3333-4444-555555555555";
const SHELL = `<html><head><meta name="description" content="" /><meta name="robots" content="index, follow" /><link rel="canonical" href="https://uniquebrains.org/" /><title>Home</title><meta property="og:title" content="" /><meta property="og:description" content="" /><meta property="og:url" content="" /></head><body><div id="root"></div></body></html>`;

const makeEnv = (prerendered?: string) => ({
  ASSETS: {
    fetch: async (input: URL | Request) => {
      const path = new URL(input instanceof Request ? input.url : input).pathname;
      if (prerendered && path === `/care/diagnosis/${ID}`) {
        return new Response(prerendered, { status: 200 });
      }
      if (path === "/app-shell") return new Response(SHELL);
      if (path === "/public-env.json") return Response.json({ url: "http://db", anonKey: "anon" });
      return new Response("", { status: 404 });
    },
  },
});

const get = (rows: unknown[], resourceId = ID, env = makeEnv()) => {
  const fetchSpy = vi.fn(async () => Response.json(rows));
  vi.stubGlobal("fetch", fetchSpy);
  const request = new Request(`https://uniquebrains.org/care/diagnosis/${resourceId}`);
  return {
    resPromise: onRequestGet({ request, env, params: { milestone: "diagnosis", resourceId } }),
    fetchSpy,
  };
};

describe("care listing page function", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("serves a prerendered file when one exists", async () => {
    const { resPromise, fetchSpy } = get([], ID, makeEnv("<html>prerendered</html>"));
    const res = await resPromise;
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("<html>prerendered</html>");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("escapes listing fields and injects meta, OG tags, canonical URL and body", async () => {
    const name = `"><script>alert('x')</script> & $& $'`;
    const { resPromise, fetchSpy } = get([
      {
        milestone: "diagnosis",
        name,
        city: "<b>Boston</b>",
        description: "Support <img src=x onerror=alert(1)> clinic",
      },
    ]);
    const res = await resPromise;
    const html = await res.text();
    const expectedUrl = `https://uniquebrains.org/care/diagnosis/${ID}`;

    expect(res.status).toBe(200);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
    expect(html).not.toContain("<img");
    expect(html).toContain(
      "<h1>&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; $&amp; $&#39;</h1>",
    );
    expect(html).toContain("<p>&lt;b&gt;Boston&lt;/b&gt;</p>");
    expect(html).toContain(`<link rel="canonical" href="${expectedUrl}" />`);
    expect(html).toContain(`<meta property="og:url" content="${expectedUrl}" />`);
    expect(html).toContain(`<meta property="og:title" content="&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; $&amp; $&#39; in &lt;b&gt;Boston&lt;/b&gt; | UniqueBrains" />`);
    expect(html).toContain(`<meta property="og:description" content="Support &lt;img src=x onerror=alert(1)&gt; clinic" />`);

    const [fetchedUrl, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    const parsed = new URL(fetchedUrl);
    expect(parsed.pathname).toBe("/rest/v1/care_resources");
    expect(parsed.searchParams.get("select")).toBe("milestone,name,city,description");
    expect(parsed.searchParams.get("status")).toBe("eq.published");
    expect(init.headers).toEqual({ apikey: "anon", Authorization: "Bearer anon" });
  });

  it("404s an unknown or hidden listing", async () => {
    const { resPromise } = get([]);
    const res = await resPromise;
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('content="noindex, nofollow"');
  });

  it("404s a non-UUID listing id without calling Supabase", async () => {
    const { resPromise, fetchSpy } = get([], "not-a-uuid");
    const res = await resPromise;
    expect(res.status).toBe(404);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
