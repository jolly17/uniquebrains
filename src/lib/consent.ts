import * as CookieConsent from "vanilla-cookieconsent";

import { setAnalyticsConsent } from "@/utils/analytics";

const sync = () => setAnalyticsConsent(CookieConsent.acceptedCategory("analytics"));

export const showCookieSettings = () => CookieConsent.showPreferences();

export const initConsent = () =>
  CookieConsent.run({
    onConsent: sync,
    onChange: sync,
    guiOptions: { consentModal: { layout: "box", equalWeightButtons: true } },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: { autoClear: { cookies: [{ name: /^_ga/ }] } },
    },
    language: {
      default: "en",
      translations: {
        en: {
          consentModal: {
            title: "Can we count your visit?",
            description:
              'We use analytics cookies to see which pages help people. No ads. <a href="/privacy-policy">Privacy policy</a>',
            acceptAllBtn: "Accept",
            acceptNecessaryBtn: "Decline",
          },
          preferencesModal: {
            title: "Cookie settings",
            savePreferencesBtn: "Save",
            acceptAllBtn: "Accept all",
            acceptNecessaryBtn: "Decline all",
            closeIconLabel: "Close",
            sections: [
              {
                title: "Necessary",
                description: "Keeps you signed in and remembers your settings.",
                linkedCategory: "necessary",
              },
              {
                title: "Analytics",
                description: "Google Analytics, so we can see what works and what doesn't.",
                linkedCategory: "analytics",
              },
            ],
          },
        },
      },
    },
  });
