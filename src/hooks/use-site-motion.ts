import { useEffect, type RefObject } from "react";

/** Progressive enhancement keeps content visible without animation support. */
export function useSiteMotion(ref: RefObject<HTMLDivElement | null>, pageKey: string) {
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop = () => {};
    const start = () => {
      stop();
      if (preference.matches) return;
      const animations = new Set<Animation>();
      const images = Array.from(root.querySelectorAll<HTMLImageElement>("main .e-image img"));
      const visibleImages = new Set<HTMLImageElement>();
      let frame = 0;
      const update = () => {
        frame = 0;
        const height = window.innerHeight;
        const limit = window.innerWidth < 768 ? 8 : 22;
        visibleImages.forEach(img => {
          const bounds = img.parentElement?.getBoundingClientRect();
          if (!bounds) return;
          const progress = (height / 2 - bounds.top - bounds.height / 2) / height;
          const offset = Math.max(-limit, Math.min(limit, progress * limit * 2));
          img.style.setProperty("--parallax-y", `${offset.toFixed(2)}px`);
        });
      };
      const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
      const parallax = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const img = entry.target as HTMLImageElement;
          if (entry.isIntersecting) visibleImages.add(img);
          else visibleImages.delete(img);
        });
        schedule();
      }, { rootMargin: "60px" });
      images.forEach(img => { img.classList.add("motion-parallax"); parallax.observe(img); });
      const reveal = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          reveal.unobserve(entry.target);
          if (typeof entry.target.animate !== "function") return;
          const animation = entry.target.animate([
            { opacity: 0.35, transform: "translateY(16px)" },
            { opacity: 1, transform: "translateY(0)" },
          ], { duration: 600, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
          animations.add(animation);
          animation.onfinish = () => animations.delete(animation);
        });
      }, { threshold: 0.08 });
      root.querySelectorAll("main .e-heading, main .e-text, main .table-wrap, main .service-item, main .team-item, main .testimonial, main .e-icon-box").forEach(el => reveal.observe(el));
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      schedule();
      stop = () => {
        cancelAnimationFrame(frame);
        reveal.disconnect();
        parallax.disconnect();
        window.removeEventListener("scroll", schedule);
        window.removeEventListener("resize", schedule);
        animations.forEach(animation => animation.cancel());
        images.forEach(img => { img.classList.remove("motion-parallax"); img.style.removeProperty("--parallax-y"); });
      };
    };
    start();
    preference.addEventListener("change", start);
    return () => { stop(); preference.removeEventListener("change", start); };
  }, [ref, pageKey]);
}
