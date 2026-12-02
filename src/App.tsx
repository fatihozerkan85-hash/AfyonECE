import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Lightbox, type LbItem } from './components/Lightbox';
import { MapSection } from './components/MapSection';
import { PlanStage } from './components/PlanStage';
import { ToastHost, toast } from './components/Toast';
import { GALLERY, imgSet, type GalleryTab } from './data/gallery';
import { ROOM_TABLE } from './data/rooms';
import { useLang } from './i18n/LanguageContext';
import type { I18nKey } from './i18n';
import { splitLinesHtml, useMotion } from './hooks/useMotion';
import { scrollToId, useSmoothScroll } from './hooks/useSmoothScroll';

gsap.registerPlugin(ScrollTrigger);

const NAV: { href: string; key: I18nKey; n: string }[] = [
  { href: '#proje', key: 'nav.project', n: '01' },
  { href: '#daire', key: 'nav.unit', n: '02' },
  { href: '/daire-secici/', key: 'nav.picker', n: '03' },
  { href: '#tur', key: 'nav.tour', n: '04' },
  { href: '#galeri', key: 'nav.gallery', n: '05' },
  { href: '#konum', key: 'nav.location', n: '06' },
  { href: '#iletisim', key: 'nav.contact', n: '07' },
];

function RevealHtml({
  as: Tag = 'h2',
  i18nKey,
  className,
}: {
  as?: 'h2' | 'h3' | 'p';
  i18nKey: I18nKey;
  className?: string;
}) {
  const { t } = useLang();
  const html = useMemo(() => splitLinesHtml(t(i18nKey)), [t, i18nKey]);
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function App() {
  const { lang, setLang, t, area } = useLang();
  const lenisRef = useSmoothScroll();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hdrSolid, setHdrSolid] = useState(false);
  const [hdrHidden, setHdrHidden] = useState(false);
  const [curSection, setCurSection] = useState('');
  const [galTab, setGalTab] = useState<GalleryTab>('daire');
  const [lb, setLb] = useState<{ open: boolean; items: LbItem[]; index: number }>({
    open: false,
    items: [],
    index: 0,
  });
  const [motionReady, setMotionReady] = useState(false);
  const lastY = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  useMotion(motionReady);

  useEffect(() => {
    document.body.classList.add('is-loading');
    const done = () =>
      window.setTimeout(
        () => {
          document.body.classList.remove('is-loading');
          setMotionReady(true);
        },
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1100,
      );
    if (document.readyState === 'complete') done();
    else window.addEventListener('load', done);
    const failsafe = window.setTimeout(() => document.body.classList.remove('is-loading'), 3500);
    return () => {
      window.removeEventListener('load', done);
      window.clearTimeout(failsafe);
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (window.matchMedia('(max-width: 820px)').matches) {
      v.poster = '/assets/img/hero_poster_m_full.jpg';
    }
    v.play().catch(() => {});
  }, []);

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    const lenis = lenisRef.current;
    if (menuOpen) lenis?.stop();
    else lenis?.start();
  }, [menuOpen, lenisRef]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setHdrSolid(y > window.innerHeight * 0.6);
      setHdrHidden(y > lastY.current + 4 && y > window.innerHeight && !menuOpen);
      if (y < lastY.current - 4) setHdrHidden(false);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen]);

  useEffect(() => {
    const spy = new IntersectionObserver(
      (es) => {
        es.forEach((e) => {
          if (e.isIntersecting) setCurSection('#' + e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ['proje', 'daire', 'tur', 'galeri', 'konum', 'iletisim'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
    return () => spy.disconnect();
  }, []);

  const onNav = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!href.startsWith('#')) {
        setMenuOpen(false);
        return;
      }
      e.preventDefault();
      setMenuOpen(false);
      scrollToId(href.slice(1), lenisRef.current);
    },
    [lenisRef],
  );

  const openTour = useCallback(() => {
    const url = import.meta.env.VITE_TOUR_URL || '/exterior-tour.html';
    const mobile = window.matchMedia('(max-width: 820px), (hover: none)').matches;
    if (mobile) window.location.assign(url);
    else window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const openGalleryLb = useCallback(
    (tab: GalleryTab, i: number) => {
      const items = GALLERY[tab].map(([n, cap]) => {
        const im = imgSet(n);
        return { src: im.l, srcM: im.m, cap: t(`cap.${cap}` as I18nKey) };
      });
      setLb({ open: true, items, index: i });
    },
    [t],
  );

  const switchGalTab = (tab: GalleryTab) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const grid = document.getElementById('grid');
    if (!grid || reduce) {
      setGalTab(tab);
      return;
    }
    gsap.to(grid, {
      opacity: 0,
      duration: 0.25,
      onComplete: () => {
        setGalTab(tab);
        requestAnimationFrame(() => {
          gsap.to(grid, { opacity: 1, duration: 0.4 });
          ScrollTrigger.refresh();
        });
      },
    });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    const name = (f.elements.namedItem('name') as HTMLInputElement).value.trim();
    const phone = (f.elements.namedItem('phone') as HTMLInputElement).value.trim();
    const ok = (f.elements.namedItem('kvkk') as HTMLInputElement).checked;
    if (!name || !phone || !ok) {
      toast(t('toast.invalid'));
      return;
    }
    toast(t('toast.demo'));
    f.reset();
  };

  const hdrClass = `hdr${hdrSolid ? ' is-solid' : ''}${hdrHidden ? ' is-hidden' : ''}`;

  return (
    <>
      <div className="loader" aria-hidden="true">
        <img src="/assets/img/logo-ece.png" alt="" className="loader__logo" width={280} height={122} />
        <span className="loader__line" />
      </div>

      <header className={hdrClass} id="hdr">
        <a href="#top" className="hdr__logo" aria-label={t('aria.logo')} onClick={(e) => onNav(e, '#top')}>
          <img src="/assets/img/logo-ece.png" alt="ECE" width={112} height={49} />
        </a>
        <nav className="hdr__nav" aria-label={t('aria.nav')}>
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className={`ux-underline${curSection === n.href ? ' is-current' : ''}`}
              onClick={(e) => onNav(e, n.href)}
            >
              {t(n.key)}
            </a>
          ))}
        </nav>
        <div className="hdr__right">
          <div className="lang" role="group" aria-label={t('aria.lang')}>
            <button
              type="button"
              data-lang="tr"
              className={`ux-underline${lang === 'tr' ? ' is-active' : ''}`}
              onClick={() => setLang('tr')}
            >
              TR
            </button>
            <span>|</span>
            <button
              type="button"
              data-lang="en"
              className={`ux-underline${lang === 'en' ? ' is-active' : ''}`}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
          <a href="#iletisim" className="btn btn--line hdr__cta ux-btn" onClick={(e) => onNav(e, '#iletisim')}>
            {t('cta.info')}
          </a>
          <button
            className="burger"
            type="button"
            aria-label={t('aria.menu')}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <div className="mnav" id="mnav" aria-hidden={!menuOpen}>
        <nav>
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={(e) => onNav(e, n.href)}>
              <em>{n.n}</em>
              <span>{t(n.key)}</span>
            </a>
          ))}
        </nav>
        <div className="mnav__foot">
          <a href="tel:+905313020700">0531 302 07 00</a>
          <a href="https://wa.me/905313020700" target="_blank" rel="noopener">
            WhatsApp
          </a>
        </div>
      </div>

      <main id="top">
        <section className="hero" id="hero">
          <div className="hero__media">
            <video
              ref={videoRef}
              className="hero__video"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster="/assets/img/hero_poster_full.jpg"
            >
              <source src="/assets/video/hero-720-full.mp4" type="video/mp4" media="(max-width: 820px)" />
              <source src="/assets/video/hero-1280-full.mp4" type="video/mp4" />
            </video>
            <div className="hero__shade" />
          </div>
          <div className="hero__inner">
            <p className="eyebrow hero__eyebrow">{t('hero.eyebrow')}</p>
            <h1 className="hero__title">
              <span className="hero__caps">
                <span className="ln">ECE PRESTIGE</span>
              </span>
              <span className="hero__script">
                <span className="ln">{t('hero.script')}</span>
              </span>
            </h1>
            <p className="hero__sub">
              <span className="ln">{t('hero.sub')}</span>
            </p>
            <div className="hero__ctas">
              <a href="#tur" className="btn btn--solid ux-btn" onClick={(e) => onNav(e, '#tur')}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" />
                  <path d="M10 8.5v7l5.5-3.5z" fill="currentColor" />
                </svg>
                <span>{t('cta.tour')}</span>
              </a>
              <a href="#iletisim" className="btn btn--line ux-btn" onClick={(e) => onNav(e, '#iletisim')}>
                {t('cta.info')}
              </a>
            </div>
          </div>
          <a
            href="#proje"
            className="hero__scroll"
            aria-label={t('aria.scroll')}
            onClick={(e) => onNav(e, '#proje')}
          >
            <span>{t('hero.scroll')}</span>
            <i />
          </a>
          <p className="hero__name">2+1 · {area('81,65')} m²</p>
        </section>

        <section className="intro" id="proje">
          <p className="eyebrow reveal ux-eyebrow">{t('story.eyebrow')}</p>
          <RevealHtml as="h2" className="display reveal-lines ux-heading" i18nKey="story.title" />
          <div className="facts reveal">
            <div>
              <b>2+1</b>
              <span>{t('facts.type')}</span>
            </div>
            <div>
              <b>{area('81,65')} m²</b>
              <span>{t('facts.net')}</span>
            </div>
            <div>
              <b>{area('4,80')} m²</b>
              <span>{t('facts.balcony')}</span>
            </div>
            <div>
              <b className="ph">{t('ph.delivery')}</b>
              <span>{t('facts.delivery')}</span>
            </div>
          </div>
        </section>

        <section className="story story--a">
          <figure className="story__img clip">
            <img
              data-par
              src="/assets/img/facade_03-m.jpg"
              srcSet="/assets/img/facade_03-m.jpg 1200w, /assets/img/facade_03-l.jpg 1920w"
              sizes="(max-width:820px) 100vw, 55vw"
              alt={t('img.facadeEvening')}
              loading="lazy"
              width={1920}
              height={1920}
            />
          </figure>
          <div className="story__txt">
            <p className="eyebrow reveal ux-eyebrow">
              <span className="num">01</span> <span>{t('s1.eyebrow')}</span>
            </p>
            <RevealHtml as="h3" className="h3 reveal-lines ux-heading" i18nKey="s1.title" />
            <p className="body reveal">{t('s1.body')}</p>
          </div>
        </section>

        <section className="bleed" aria-label={t('aria.facade')}>
          <div className="bleed__img">
            <img
              data-par="18"
              src="/assets/img/facade_05-m.jpg"
              srcSet="/assets/img/facade_05-m.jpg 1200w, /assets/img/facade_05-l.jpg 1920w"
              sizes="100vw"
              alt={t('img.facadeNight')}
              loading="lazy"
              width={1920}
              height={1434}
            />
          </div>
          <blockquote className="bleed__quote">
            <RevealHtml as="p" className="reveal-lines ux-heading" i18nKey="bleed.quote" />
          </blockquote>
        </section>

        <section className="story story--b">
          <div className="story__txt">
            <p className="eyebrow reveal ux-eyebrow">
              <span className="num">02</span> <span>{t('s2.eyebrow')}</span>
            </p>
            <RevealHtml as="h3" className="h3 reveal-lines ux-heading" i18nKey="s2.title" />
            <p className="body reveal">{t('s2.body')}</p>
          </div>
          <div className="story__pair">
            <figure className="story__img clip">
              <img
                data-par
                src="/assets/img/salon_03-m.jpg"
                srcSet="/assets/img/salon_03-m.jpg 1200w, /assets/img/salon_03-l.jpg 1600w"
                sizes="(max-width:820px) 100vw, 50vw"
                alt={t('img.salon')}
                loading="lazy"
                width={1600}
                height={893}
              />
            </figure>
            <figure className="story__img story__img--sm clip">
              <img
                data-par="10"
                src="/assets/img/mutfak_02-m.jpg"
                srcSet="/assets/img/mutfak_02-s.jpg 560w, /assets/img/mutfak_02-m.jpg 1200w"
                sizes="(max-width:820px) 60vw, 22vw"
                alt={t('img.kitchen')}
                loading="lazy"
                width={1200}
                height={1200}
              />
            </figure>
          </div>
        </section>

        <section className="story story--a story--c">
          <figure className="story__img clip">
            <img
              data-par
              src="/assets/img/other_hol_02-m.jpg"
              srcSet="/assets/img/other_hol_02-m.jpg 1200w, /assets/img/other_hol_02-l.jpg 1600w"
              sizes="(max-width:820px) 100vw, 45vw"
              alt={t('img.lobby')}
              loading="lazy"
              width={1600}
              height={1600}
            />
          </figure>
          <div className="story__txt">
            <p className="eyebrow reveal ux-eyebrow">
              <span className="num">03</span> <span>{t('s3.eyebrow')}</span>
            </p>
            <RevealHtml as="h3" className="h3 reveal-lines ux-heading" i18nKey="s3.title" />
            <p className="body reveal">{t('s3.body')}</p>
          </div>
        </section>

        <section className="unit" id="daire">
          <div className="unit__head">
            <p className="eyebrow reveal ux-eyebrow">{t('unit.eyebrow')}</p>
            <RevealHtml as="h2" className="display reveal-lines ux-heading" i18nKey="unit.title" />
          </div>
          <div className="unit__grid">
            <div className="unit__card reveal">
              <div className="unit__big">
                <span className="unit__type">2+1</span>
                <span className="unit__m2">
                  {area('81,65')}
                  <small>m²</small>
                </span>
              </div>
              <p className="unit__note">{t('unit.note')}</p>
              <table className="rooms">
                <tbody>
                  {ROOM_TABLE.map((r) => (
                    <tr key={r.key} className={r.key === 'room.balkon' ? 'rooms__bal' : undefined}>
                      <td>{t(r.key)}</td>
                      <td>
                        {area(r.m2)} m²
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PlanStage
              onZoom={(items, index) => setLb({ open: true, items, index })}
            />
          </div>
        </section>

        <section className="tour" id="tur">
          <button type="button" className="tour__card" aria-label={t('cta.tour')} onClick={openTour}>
            <div className="tour__img">
              <img
                data-par="12"
                src="/assets/img/salon_04-m.jpg"
                srcSet="/assets/img/salon_04-m.jpg 1200w, /assets/img/salon_04-l.jpg 1600w"
                sizes="100vw"
                alt={t('img.tourPreview')}
                loading="lazy"
                width={1600}
                height={893}
              />
            </div>
            <div className="tour__shade" />
            <div className="tour__content">
              <p className="eyebrow">{t('tour.eyebrow')}</p>
              <RevealHtml as="h2" className="display ux-heading" i18nKey="tour.title" />
              <p className="body">{t('tour.body')}</p>
            </div>
            <span className="tour__play">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="58" fill="none" stroke="currentColor" strokeWidth=".8" />
                <path d="M51 44v32l26-16z" fill="currentColor" />
              </svg>
              <span className="tour__deg">360°</span>
            </span>
            <span className="tour__label">{t('cta.tour')}</span>
          </button>
        </section>

        <section className="gallery" id="galeri">
          <div className="gallery__head">
            <div>
              <p className="eyebrow reveal ux-eyebrow">{t('gal.eyebrow')}</p>
              <RevealHtml as="h2" className="display reveal-lines ux-heading" i18nKey="gal.title" />
            </div>
            <div className="tabs reveal" role="tablist">
              {(
                [
                  ['daire', 'gal.tab.unit'],
                  ['ortak', 'gal.tab.common'],
                  ['dis', 'gal.tab.facade'],
                ] as const
              ).map(([id, key]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  className={`ux-underline${galTab === id ? ' is-active' : ''}`}
                  aria-selected={galTab === id}
                  onClick={() => switchGalTab(id)}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid" id="grid">
            {GALLERY[galTab].map(([n, cap, cls], i) => {
              const im = imgSet(n);
              const caption = t(`cap.${cap}` as I18nKey);
              return (
                <figure
                  key={`${galTab}-${n}`}
                  className={`gi ${cls}`.trim()}
                  tabIndex={0}
                  role="button"
                  aria-label={caption}
                  onClick={() => openGalleryLb(galTab, i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') openGalleryLb(galTab, i);
                  }}
                >
                  <img
                    src={im.m}
                    srcSet={`${im.s} 560w, ${im.m} 1200w`}
                    sizes={`(max-width:820px) 50vw, ${cls === 'w8' ? '60vw' : '33vw'}`}
                    alt={caption}
                    loading="lazy"
                    decoding="async"
                    onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
                    ref={(el) => {
                      if (el && el.complete && el.naturalWidth) el.classList.add('is-loaded');
                    }}
                  />
                  <figcaption>{caption}</figcaption>
                </figure>
              );
            })}
          </div>
        </section>

        <section className="loc" id="konum">
          <div className="loc__txt">
            <p className="eyebrow reveal ux-eyebrow">{t('loc.eyebrow')}</p>
            <RevealHtml as="h2" className="display reveal-lines ux-heading" i18nKey="loc.title" />
            <dl className="loc__addr reveal">
              <dt>{t('loc.label')}</dt>
              <dd>
                Karşıyaka Mah. 5202 Ada 4 Parsel,
                <br />
                Merkez / Afyonkarahisar
              </dd>
            </dl>
            <p className="loc__note reveal">{t('loc.ring')}</p>
            <p className="ph ph--block reveal">{t('ph.nearby')}</p>
            <div className="loc__links reveal">
              <a
                className="btn btn--line ux-btn"
                href="https://www.google.com/maps/dir/?api=1&destination=38.78720,30.54514"
                target="_blank"
                rel="noopener"
              >
                {t('loc.dir')}
              </a>
              <a
                className="link ux-underline"
                href="https://parselsorgu.tkgm.gov.tr/"
                target="_blank"
                rel="noopener"
              >
                {t('loc.parcel')}
              </a>
            </div>
          </div>
          <MapSection />
        </section>

        <section className="contact" id="iletisim">
          <div className="contact__bg">
            <img
              data-par="10"
              src="/assets/img/facade_04-m.jpg"
              srcSet="/assets/img/facade_04-m.jpg 1200w, /assets/img/facade_04-l.jpg 1920w"
              sizes="100vw"
              alt=""
              loading="lazy"
              width={1920}
              height={1920}
            />
          </div>
          <div className="contact__inner">
            <div className="contact__txt">
              <p className="eyebrow reveal ux-eyebrow">{t('ct.eyebrow')}</p>
              <RevealHtml as="h2" className="display reveal-lines ux-heading" i18nKey="ct.title" />
              <div className="contact__rows reveal">
                <a href="tel:+905313020700" className="crow ux-crow">
                  <span>{t('ct.phone')}</span>
                  <b>0531 302 07 00</b>
                </a>
                <a href="https://wa.me/905313020700" target="_blank" rel="noopener" className="crow ux-crow">
                  <span>WhatsApp</span>
                  <b>{t('ct.wa')}</b>
                </a>
                <div className="crow">
                  <span>{t('ct.office')}</span>
                  <b className="crow__addr">
                    Mecidiye Mah. 4. Sokak No:27/A/A
                    <br />
                    Merkez / Afyonkarahisar
                  </b>
                </div>
              </div>
            </div>
            <form className="form reveal" id="form" noValidate onSubmit={onSubmit}>
              <label>
                <span>{t('f.name')}</span>
                <input name="name" required autoComplete="name" />
              </label>
              <label>
                <span>{t('f.phone')}</span>
                <input name="phone" type="tel" required autoComplete="tel" />
              </label>
              <label>
                <span>{t('f.email')}</span>
                <input name="email" type="email" autoComplete="email" />
              </label>
              <label>
                <span>{t('f.msg')}</span>
                <textarea name="msg" rows={3} />
              </label>
              <label className="form__kvkk">
                <input type="checkbox" name="kvkk" required />{' '}
                <span>{t('f.kvkk')}</span> <span className="ph">{t('ph.kvkk')}</span>
              </label>
              <button className="btn btn--solid ux-btn" type="submit">
                {t('f.send')}
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="ftr">
        <img src="/assets/img/logo-ece.png" alt="ECE" width={150} height={65} loading="lazy" />
        <div className="ftr__legal">
          <p>ECE Afyon İnşaat Emlak Otomotiv Turizm Sanayi ve Tic. Ltd. Şti.</p>
          <p>Mecidiye Mah. 4. Sokak No:27/A/A, Merkez / Afyonkarahisar</p>
        </div>
        <div className="ftr__meta">
          <a href="tel:+905313020700">0531 302 07 00</a>
          <span>{t('ftr.copy')}</span>
          <span className="ftr__disc">{t('ftr.disc')}</span>
        </div>
      </footer>

      <Lightbox
        open={lb.open}
        items={lb.items}
        index={lb.index}
        onClose={() => setLb((s) => ({ ...s, open: false }))}
        onIndex={(i) => setLb((s) => ({ ...s, index: i }))}
        stopScroll={() => lenisRef.current?.stop()}
        startScroll={() => lenisRef.current?.start()}
      />
      <ToastHost />
    </>
  );
}
