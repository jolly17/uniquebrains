declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_ID = "G-81HF8BMHMH";

type Method = "email" | "google";
type Enroll = { course_id: string; paid: boolean };
type None = Record<string, never>;

// the list of events, keep TECHNICAL_DOCS.md in step. no personal data in here
export type Events = {
  sign_up_start: { method: Method };
  sign_up_complete: { method: Method };
  start_teaching_click: { location: "landing" | "courses" | "menu" | "my_courses" };
  login: { method: Method };
  enroll_click: Enroll;
  enroll_success: Enroll;
  enroll_blocked_login: Enroll;
  search: { term: string; results: number };
  filter_change: { filter: "category"; value: string; results: number };
  share: { content_type: "question" | "reply" | "resource" | "article" | "course"; method: string };
  cta_click: { location: "hero" | "band" | "footer" | "professionals"; label: string };
  donate_click: None;
  feedback_click: None;
  question_asked: None;
  answer_posted: None;
  notification_opened: { type: string };
  preference_changed: { type: string; channel: string };
  follow_toggled: { kind: "topic" | "course_category" | "question"; following: boolean };
  claim_started: None;
  claim_submitted: None;
  claim_approved: None;
  practice_create_started: None;
  credential_submitted: None;
  work_email_sent: None;
  work_email_confirmed: None;
  join_requested: None;
  request_approved: None;
  professional_answer_viewed: None;
  report_submitted: { kind: "answer" | "question" | "listing" | "profile" };
};

export const trackEvent = <K extends keyof Events>(
  name: K,
  ...[params]: Events[K] extends None ? [] : [Events[K]]
) => window.gtag?.("event", name, params ?? {});

// for typed text: emails, phone-ish numbers and any names we know about
export const scrub = (text: string, names: string[] = []) => {
  const words = names.flatMap((n) => n.toLowerCase().split(/\s+/)).filter((w) => w.length > 2);
  return text
    .toLowerCase()
    .replace(/\S+@\S+/g, "[email]")
    .replace(/\+?\d[\d\s().-]{5,}\d/g, "[number]")
    .split(/\s+/)
    .map((w) => (words.includes(w) ? "[name]" : w))
    .join(" ")
    .trim()
    .slice(0, 100);
};

// search text and auth codes don't belong in page urls
export const cleanPath = (pathname: string, search: string) => {
  const params = new URLSearchParams(search);
  ["q", "code", "token", "email"].forEach((key) => params.delete(key));
  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
};

export const trackPageView = (path: string, title?: string) => {
  // update moves later events to this page, otherwise they keep the landing one.
  // sends no page view itself, GA's history events setting does that
  window.gtag?.("config", GA_ID, {
    update: true,
    page_location: window.location.origin + path,
    page_title: title || document.title,
  });
};

// GA's setting misses the first page, so send it once they're ok with being counted
let landing: string | undefined;

export const setAnalyticsConsent = (granted: boolean) => {
  window.gtag?.("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
  if (!granted || !landing) return;
  window.gtag?.("event", "page_view", { page_location: landing });
  landing = undefined;
};

export const initAnalytics = () => {
  window.dataLayer = window.dataLayer || [];
  // gtag.js only reads the arguments object, not an array
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  landing = window.location.origin + cleanPath(window.location.pathname, window.location.search);
  window.gtag("config", GA_ID, {
    send_page_view: false,
    page_location: landing,
    ...(import.meta.env.DEV && { debug_mode: true }),
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
};
