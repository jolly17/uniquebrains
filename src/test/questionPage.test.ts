import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequestGet } from "../../functions/community/[topic]/question/[id].js";

const ID = "11111111-2222-3333-4444-555555555555";
const SHELL = `<html><head><meta name="description" content="" /><meta name="robots" content="index, follow" /><link rel="canonical" href="https://uniquebrains.org/" /><title>Home</title><meta property="og:title" content="" /></head><body><div id="root"></div></body></html>`;

const env = {
  ASSETS: {
    fetch: async (input: URL | Request) => {
      const path = new URL(input instanceof Request ? input.url : input).pathname;
      if (path === "/app-shell") return new Response(SHELL);
      if (path === "/public-env.json") return Response.json({ url: "http://db", anonKey: "anon" });
      return new Response("", { status: 404 });
    },
  },
};

const get = (rows: unknown[]) => {
  vi.stubGlobal("fetch", async () => Response.json(rows));
  const request = new Request(`https://uniquebrains.org/community/adhd/question/${ID}`);
  return onRequestGet({ request, env, params: { topic: "adhd", id: ID } });
};

describe("question page function", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("escapes what people typed", async () => {
    const title = `"><script>alert('x')</script> & $& $'`;
    const res = await get([{ title, topics: { slug: "adhd", name: "<b>ADHD</b>" } }]);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
    expect(html).toContain(
      "<h1>&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; $&amp; $&#39;</h1>",
    );
    expect(html).toContain(`href="https://uniquebrains.org/community/adhd/question/${ID}"`);
  });

  it("404s a question the public cannot see", async () => {
    const res = await get([]);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('content="noindex, nofollow"');
  });
});
