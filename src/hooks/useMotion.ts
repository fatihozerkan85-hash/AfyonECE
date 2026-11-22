import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useMotion(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      document.querySelectorAll<HTMLElement>('.rl__i').forEach((i) => {
        i.style.transform = 'none';
      });
      return;
    }

    const tl = gsap.timeline({ delay: 0.15 });
    tl.from('.hero__video', { scale: 1.22, duration: 2.6, ease: 'power2.out' }, 0)
      .from('.hero__eyebrow', { opacity: 0, y: 14, duration: 1, ease: 'power3.out' }, 0.3)
      .from('.hero__caps .ln', { yPercent: 105, duration: 1.4, ease: 'power4.out' }, 0.4)
      .from('.hero__script .ln', { yPercent: 110, duration: 1.4, ease: 'power4.out' }, 0.6)
      .from('.hero__sub .ln', { yPercent: 110, duration: 1.1, ease: 'power3.out' }, 0.85)
      .from('.hero__ctas .btn', { opacity: 0, y: 20, duration: 1, stagger: 0.1, ease: 'power3.out' }, 1)
      .from('.hdr, .hero__scroll, .hero__name', { opacity: 0, duration: 1.2 }, 1.1);

    gsap.to('.hero__media', {
      yPercent: 22,
      scale: 1.08,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.to('.hero__inner', {
      yPercent: -35,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '70% top', scrub: true },
    });

    document.querySelectorAll<HTMLElement>('.reveal-lines').forEach((el) => {
      const parts = el.querySelectorAll('.rl__i');
      if (!parts.length) return;
      gsap.fromTo(
        parts,
        { yPercent: 110 },
        {
          yPercent: 0,
          duration: 1.3,
          ease: 'power4.out',
          stagger: 0.09,
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
            onEnter: () => {
              el.dataset.shown = '1';
            },
          },
        },
      );
    });

    document.querySelectorAll<HTMLElement>('.reveal').forEach((el) => {
      gsap.from(el, {
        opacity: 0,
        y: 36,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    });

    document.querySelectorAll<HTMLElement>('.clip').forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: 'inset(18% 12% 18% 12%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 35%', scrub: 1 },
        },
      );
    });

    document.querySelectorAll<HTMLElement>('[data-par]').forEach((img) => {
      const amt = Number(img.dataset.par) || 12;
      gsap.fromTo(
        img,
        { yPercent: -amt / 2 },
        {
          yPercent: amt / 2,
          ease: 'none',
          scrollTrigger: {
            trigger: img.closest('section,figure'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    });

    gsap.from('.bleed__img', {
      scale: 1.18,
      ease: 'none',
      scrollTrigger: { trigger: '.bleed', start: 'top bottom', end: 'center center', scrub: true },
    });
    gsap.from('.tour__card', {
      clipPath: 'inset(8% 6% 8% 6%)',
      ease: 'power2.out',
      scrollTrigger: { trigger: '.tour', start: 'top 90%', end: 'top 25%', scrub: 1 },
    });
    gsap.from('.tour__play', {
      scale: 0.6,
      opacity: 0,
      duration: 1.4,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.tour', start: 'top 50%', once: true },
    });
    gsap.from('.facts > div', {
      opacity: 0,
      y: 30,
      duration: 1,
      stagger: 0.12,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.facts', start: 'top 88%', once: true },
    });
    gsap.from('.rooms tr', {
      opacity: 0,
      x: -20,
      duration: 0.8,
      stagger: 0.06,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.rooms', start: 'top 85%', once: true },
    });

    return () => {
      ScrollTrigger.getAll().forEach((s) => s.kill());
    };
  }, [ready]);
}

export function splitLinesHtml(html: string): string {
  return html
    .split(/<br\s*\/?>/i)
    .map((p) => `<span class="rl"><span class="rl__i">${p}</span></span>`)
    .join('');
}
