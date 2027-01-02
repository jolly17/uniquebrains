// loaded on demand by the landing page, gsap is too big for the main bundle
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

export function animateLanding(page: HTMLElement, title: HTMLElement | null) {
  const ctx = gsap.context(() => {
    if (title) {
      const split = SplitText.create(title, { type: "words" });
      gsap.from(split.words, {
        y: 22,
        rotation: 1.5,
        opacity: 0,
        duration: 0.55,
        stagger: 0.04,
        ease: "power3.out",
        clearProps: "transform",
        onComplete: () => split.revert(),
      });
    }

    for (const el of gsap.utils.toArray<HTMLElement>("[data-reveal]")) {
      // whatever is already on screen stays put
      if (el.getBoundingClientRect().top < window.innerHeight * 0.86) continue;
      gsap.from(el, {
        y: 24,
        opacity: 0,
        duration: 0.5,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: { trigger: el, start: "top 86%", once: true },
      });
    }
  }, page);

  return () => ctx.revert();
}
