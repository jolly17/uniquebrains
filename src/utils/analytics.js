// Google Analytics utility for tracking page views in SPA

export const trackPageView = (path, title) => {
  if (typeof window.gtag !== 'undefined') {
    window.gtag('config', 'G-81HF8BMHMH', {
      page_path: path,
      page_title: title || document.title
    })
  }
}
