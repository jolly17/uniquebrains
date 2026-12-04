declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export const trackPageView = (path: string, title?: string) => {
  window.gtag?.("config", "G-81HF8BMHMH", {
    page_path: path,
    page_title: title || document.title,
  });
};
