// keeps the share preview tags in sync for client side routes
const IMAGE = "https://uniquebrains.org/uniquebrains-thumbnail.png.png";

function setMeta(name: string, content: string, attribute = "name") {
  let el = document.querySelector(`meta[${attribute}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attribute, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setPage(title: string, description: string, url: string) {
  document.title = title;
  setMeta("description", description);
  const tags: [string, string][] = [
    ["og:type", "website"],
    ["og:url", url],
    ["og:title", title],
    ["og:description", description],
    ["og:image", IMAGE],
    ["twitter:card", "summary_large_image"],
    ["twitter:url", url],
    ["twitter:title", title],
    ["twitter:description", description],
    ["twitter:image", IMAGE],
  ];
  for (const [name, content] of tags) setMeta(name, content, "property");
}

export function updateCourseMetaTags(
  course: { id: string; title: string; description?: string | null } | null,
) {
  if (!course) return;
  setPage(
    `${course.title} - UniqueBrains`,
    course.description || "Join this course on UniqueBrains",
    `https://uniquebrains.org/courses/${course.id}`,
  );
  setMeta("og:image:width", "1200", "property");
  setMeta("og:image:height", "630", "property");
  setMeta("og:image:alt", `${course.title} course thumbnail`, "property");
}

export function resetMetaTags() {
  setPage(
    "UniqueBrains - Learning Marketplace for Unique Minds",
    "Where every brain learns differently. Live classes for neurodivergent children with personalized learning.",
    "https://uniquebrains.org/",
  );
}
