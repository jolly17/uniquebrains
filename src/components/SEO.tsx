import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const BASE_URL = "https://uniquebrains.org";
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png?v=20261211`;

type Props = {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "article";
  jsonLd?: object;
};

// index.html and the prerender scripts write these tags, so update them in place
function setMeta(key: string, content: string, attr: "name" | "property" = "name") {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

export default function SEO({
  title = "UniqueBrains - Where the Neurodiverse Community Connects and Thrives",
  description = "A platform built for neurodivergent individuals and families. Learn with free courses, connect with supportive community, access curated content, and find care resources—all in one place.",
  keywords,
  canonical,
  image = DEFAULT_IMAGE,
  noindex = false,
  type = "website",
  jsonLd,
}: Props) {
  const { pathname } = useLocation();
  const url = canonical || `${BASE_URL}${pathname}`;

  useEffect(() => {
    document.title = title;
    setMeta("description", description);
    if (keywords) setMeta("keywords", keywords);
    setMeta("robots", noindex ? "noindex, nofollow" : "index, follow");

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;

    for (const prefix of ["og", "twitter"]) {
      setMeta(`${prefix}:title`, title, "property");
      setMeta(`${prefix}:description`, description, "property");
      setMeta(`${prefix}:url`, url, "property");
    }
    setMeta("og:type", type, "property");
    setMeta("og:image", image, "property");
    setMeta("twitter:card", "summary_large_image", "property");
    setMeta("twitter:image", image, "property");
  }, [title, description, keywords, url, image, noindex, type]);

  const json = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    if (!json) return;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.dataset.seo = "";
    el.text = json;
    document.head.appendChild(el);
    return () => el.remove();
  }, [json]);

  return null;
}
