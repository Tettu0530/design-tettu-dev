import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { FINISHES, FINISH_MAP, type FinishId } from "./colors";
import {
  APERTURE_MODES,
  COMPARE_MODELS,
  COPY,
  FINISH_DESCRIPTIONS,
  STORAGE_OPTIONS,
  type Lang,
} from "./copy";
import { mountLiquidWordmark, type LiquidWordmarkController } from "./liquid-wordmark";
import {
  mountCameraMacroOrbitLightStage,
  mountKeynoteHeroStage,
  type OrbitLightStageController,
  type ScrollStageController,
} from "./scroll-stage";
import type {
  CloserLookFeatureId,
  CloserLookStageController,
  SnapViewId,
} from "./closer-look-stage";

export interface AeraImages {
  aeraA1DieUrl: string;
  apertureSceneUrl: string;
  vaporStudioUrl: string;
  hlCameraMacroUrl: string;
  highlights: Record<string, string>;
  controls: Record<string, string>;
}

const SNAP_VIEWS: readonly SnapViewId[] = ["angled", "front", "back", "left", "right", "top", "bottom"];

const HIGHLIGHT_AUTOPLAY_MS = 6500;

export default function AeraPage({ images }: { images: AeraImages }) {
  const { aeraA1DieUrl, apertureSceneUrl, vaporStudioUrl, hlCameraMacroUrl } = images;
  const HIGHLIGHT_IMAGES = images.highlights;
  const CONTROL_IMAGES = images.controls;
  const [lang, setLang] = useState<Lang>("ja");
  const [finish, setFinish] = useState<FinishId>("deep-slate");
  const [floatingNavVisible, setFloatingNavVisible] = useState(false);

  const [activeHighlight, setActiveHighlight] = useState(0);
  const [hlPlaying, setHlPlaying] = useState(true);
  const [hlInView, setHlInView] = useState(false);
  const [hlCycleKey, setHlCycleKey] = useState(0);

  const [activeSnapView, setActiveSnapView] = useState<SnapViewId>("angled");
  const [activeFeature, setActiveFeature] = useState<CloserLookFeatureId | null>(null);

  const [apertureIdx, setApertureIdx] = useState(0); // default f/1.6
  const [compareId, setCompareId] = useState<(typeof COMPARE_MODELS)[number]["id"]>("gen-2023");

  // Order configurator modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [storageId, setStorageId] = useState<(typeof STORAGE_OPTIONS)[number]["id"]>("48tb");
  const [orderConfirmed, setOrderConfirmed] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroWordmarkRef = useRef<HTMLDivElement>(null);
  const heroCanvasRef = useRef<HTMLDivElement>(null);
  const highlightsSectionRef = useRef<HTMLElement>(null);
  const hlCameraCanvasRef = useRef<HTMLDivElement>(null);
  const closerLookCanvasRef = useRef<HTMLDivElement>(null);
  const highlightsTrackRef = useRef<HTMLDivElement>(null);
  const controlsTrackRef = useRef<HTMLDivElement>(null);

  const heroStageRef = useRef<ScrollStageController | null>(null);
  const liquidWordmarkRef = useRef<LiquidWordmarkController | null>(null);
  const hlCameraStageRef = useRef<OrbitLightStageController | null>(null);
  const closerLookStageRef = useRef<CloserLookStageController | null>(null);
  const hlScrollRafRef = useRef(0);
  const reducedMotionRef = useRef(false);

  const t = COPY[lang];
  const currentFinishSpec = FINISH_MAP[finish];
  const currentAperture = APERTURE_MODES[apertureIdx];
  const currentCompare = COMPARE_MODELS.find((m) => m.id === compareId) ?? COMPARE_MODELS[0];
  const currentStorage = STORAGE_OPTIONS.find((s) => s.id === storageId) ?? STORAGE_OPTIONS[0];

  const finishRef = useRef<FinishId>(finish);
  const heroProgressRef = useRef(0);
  const wordmarkRevealRef = useRef(0.06);
  const activeFeatureRef = useRef<CloserLookFeatureId | null>(activeFeature);

  finishRef.current = finish;
  activeFeatureRef.current = activeFeature;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const updateHeroWordmark = useCallback((scrollProgress: number, reveal: number) => {
    const el = heroWordmarkRef.current;
    if (!el) return;
    const reducedMotion = reducedMotionRef.current;
    const scrollOp = reducedMotion ? 1 : Math.max(0.18, 1 - scrollProgress * 0.95);
    el.style.opacity = String(reveal * scrollOp);
    if (!reducedMotion) {
      const s = 1 + scrollProgress * 0.08 + (1 - reveal) * -0.04;
      const y = scrollProgress * -36;
      el.style.transform = `translate3d(0, ${y}px, 0) scale(${s})`;
    }
  }, []);

  // Viewport-aware lazy WebGL lifecycle (keeps ≤1–2 WebGL contexts active at once)
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    let closerLookGen = 0;

    const bindLazyStage = (
      el: HTMLElement | null,
      mount: () => void,
      unmount: () => void,
      rootMargin = "450px 0px",
    ) => {
      if (!el) return;
      let mounted = false;
      const io = new IntersectionObserver(
        (entries) => {
          const near = entries[0]?.isIntersecting ?? false;
          if (near && !mounted) {
            mounted = true;
            mount();
          } else if (!near && mounted) {
            mounted = false;
            unmount();
          }
        },
        { rootMargin },
      );
      io.observe(el);
      observers.push(io);
    };

    bindLazyStage(
      heroCanvasRef.current,
      () => {
        if (heroWordmarkRef.current && !liquidWordmarkRef.current) {
          liquidWordmarkRef.current = mountLiquidWordmark(heroWordmarkRef.current);
        }
        if (!heroCanvasRef.current || heroStageRef.current) return;
        const ctrl = mountKeynoteHeroStage(heroCanvasRef.current, finishRef.current, {
          onWordmarkReveal: (reveal) => {
            wordmarkRevealRef.current = reveal;
            updateHeroWordmark(heroProgressRef.current, reveal);
          },
        });
        ctrl.setProgress(heroProgressRef.current);
        heroStageRef.current = ctrl;
      },
      () => {
        heroStageRef.current?.dispose();
        heroStageRef.current = null;
        liquidWordmarkRef.current?.dispose();
        liquidWordmarkRef.current = null;
      },
      "300px 0px",
    );

    bindLazyStage(
      hlCameraCanvasRef.current,
      () => {
        if (!hlCameraCanvasRef.current || hlCameraStageRef.current) return;
        hlCameraStageRef.current = mountCameraMacroOrbitLightStage(hlCameraCanvasRef.current);
      },
      () => {
        hlCameraStageRef.current?.dispose();
        hlCameraStageRef.current = null;
      },
      "350px 0px",
    );

    bindLazyStage(
      closerLookCanvasRef.current,
      () => {
        const gen = ++closerLookGen;
        void import("./closer-look-stage").then(({ mountCloserLookStage }) => {
          if (gen !== closerLookGen || !closerLookCanvasRef.current || closerLookStageRef.current) return;
          const ctrl = mountCloserLookStage(closerLookCanvasRef.current, {
            initialFinish: finishRef.current,
            onSnapViewChange: (view) => setActiveSnapView(view),
            onUserDrag: () => setActiveFeature(null),
          });
          if (activeFeatureRef.current) {
            ctrl.setActiveFeature(activeFeatureRef.current);
          }
          closerLookStageRef.current = ctrl;
        });
      },
      () => {
        closerLookGen++;
        closerLookStageRef.current?.dispose();
        closerLookStageRef.current = null;
      },
      "400px 0px",
    );

    return () => {
      closerLookGen++;
      observers.forEach((o) => o.disconnect());
      heroStageRef.current?.dispose();
      liquidWordmarkRef.current?.dispose();
      hlCameraStageRef.current?.dispose();
      closerLookStageRef.current?.dispose();
      heroStageRef.current = null;
      liquidWordmarkRef.current = null;
      hlCameraStageRef.current = null;
      closerLookStageRef.current = null;
    };
  }, []);

  useEffect(() => {
    heroStageRef.current?.setFinish(finish);
    closerLookStageRef.current?.setFinish(finish);
  }, [finish]);

  useEffect(() => {
    closerLookStageRef.current?.setActiveFeature(activeFeature);
  }, [activeFeature]);

  // GSAP + ScrollTrigger Apple keynote scroll motion
  useEffect(() => {
    if (!rootRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      // 1. Keynote Hero entrance
      if (!reducedMotion) {
        gsap.from(".aera-hero-anim", {
          y: 18,
          opacity: 0,
          duration: 0.78,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }

      // 2. Hero WebGL + glowing wordmark parallax scrub + floating pill nav reveal
      if (heroSectionRef.current) {
        ScrollTrigger.create({
          trigger: heroSectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            heroProgressRef.current = self.progress;
            heroStageRef.current?.setProgress(self.progress);
            setFloatingNavVisible(self.progress > 0.38);
            updateHeroWordmark(self.progress, wordmarkRevealRef.current);
          },
        });
      }

      // 3. Cinematic ScrollTrigger scrubs for Full-Bleed Camera Macro, A1 Die, and Vapor Device
      if (!reducedMotion) {
        gsap.fromTo(
          ".aera-cam-bleed-img",
          { scale: 1.14 },
          {
            scale: 1.0,
            ease: "none",
            scrollTrigger: {
              trigger: ".aera-cam-bleed",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );

        gsap.fromTo(
          ".aera-cam-bleed-copy",
          { y: 24 },
          {
            y: -18,
            ease: "none",
            scrollTrigger: {
              trigger: ".aera-cam-bleed",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );

        gsap.fromTo(
          ".aera-silicon-die-img",
          { scale: 1.1, opacity: 0.65 },
          {
            scale: 1.0,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ".aera-silicon-hero",
              start: "top 85%",
              end: "center center",
              scrub: true,
            },
          },
        );

        gsap.fromTo(
          ".aera-vapor-img",
          { y: 36, scale: 0.95 },
          {
            y: 0,
            scale: 1.0,
            ease: "none",
            scrollTrigger: {
              trigger: ".aera-vapor-stage",
              start: "top 88%",
              end: "center center",
              scrub: true,
            },
          },
        );

        gsap.utils.toArray<HTMLElement>("[data-aera-reveal]").forEach((el) => {
          gsap.from(el, {
            y: 26,
            opacity: 0,
            duration: 0.72,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-aera-stagger]").forEach((group) => {
          const children = group.querySelectorAll(":scope > *");
          if (!children.length) return;
          gsap.from(children, {
            y: 22,
            opacity: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 88%",
              once: true,
            },
          });
        });
      }
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const scrollHighlightTo = useCallback((idx: number) => {
    const track = highlightsTrackRef.current;
    if (!track) return;
    const cards = track.querySelectorAll<HTMLElement>(".aera-hl-card");
    const target = cards[idx];
    if (!target) return;
    setActiveHighlight(idx);
    setHlCycleKey((k) => k + 1);
    const padLeft = Math.max(24, (window.innerWidth - 1180) / 2);
    track.scrollTo({
      left: Math.max(0, target.offsetLeft - padLeft),
      behavior: "smooth",
    });
  }, []);

  const onHighlightsScroll = useCallback(() => {
    if (hlScrollRafRef.current) return;
    hlScrollRafRef.current = requestAnimationFrame(() => {
      hlScrollRafRef.current = 0;
      const track = highlightsTrackRef.current;
      if (!track) return;
      const cards = track.querySelectorAll<HTMLElement>(".aera-hl-card");
      const center = track.scrollLeft + track.clientWidth * 0.35;
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < cards.length; i++) {
        const dist = Math.abs(cards[i].offsetLeft - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      setActiveHighlight((prev) => (prev === best ? prev : best));
    });
  }, []);

  useEffect(() => {
    return () => {
      if (hlScrollRafRef.current) cancelAnimationFrame(hlScrollRafRef.current);
    };
  }, []);

  const nudgeControls = useCallback((dir: -1 | 1) => {
    const track = controlsTrackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * 640, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const el = highlightsSectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        setHlInView(visible);
        if (visible) setHlCycleKey((k) => k + 1);
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!hlPlaying || !hlInView || reducedMotionRef.current) return;
    const total = t.highlights.items.length;
    const timer = window.setTimeout(() => {
      scrollHighlightTo((activeHighlight + 1) % total);
    }, HIGHLIGHT_AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [hlPlaying, hlInView, activeHighlight, hlCycleKey, t.highlights.items.length, scrollHighlightTo]);

  const openOrderModal = () => {
    setOrderConfirmed(false);
    setModalOpen(true);
  };

  return (
    <div ref={rootRef} className="aera-page" data-lang={lang}>
      {/* Ultra-minimal Floating Centered Dark-Glass Pill Local Nav (Exact Apple Pro restraint) */}
      <header className={`aera-pill-nav ${floatingNavVisible ? "is-visible" : ""}`}>
        <div className="aera-pill-nav-inner">
          <a href="#overview" className="aera-pill-brand">
            Aera 1
          </a>

          <div className="aera-pill-actions">
            <button
              type="button"
              className="aera-lang-btn"
              onClick={() => setLang((prev) => (prev === "ja" ? "en" : "ja"))}
              aria-label="Switch language"
            >
              <span className={lang === "ja" ? "is-active" : ""}>JP</span>
              <span>/</span>
              <span className={lang === "en" ? "is-active" : ""}>EN</span>
            </button>
            <a href="#specs" className="aera-pill-outline">
              {t.nav.more}
            </a>
            <button type="button" className="aera-pill-buy" onClick={openOrderModal}>
              {t.nav.buy}
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ================= SECTION 1: DARK KEYNOTE HERO ================= */}
        <section id="overview" ref={heroSectionRef} className="aera-hero">
          <div className="aera-hero-topbar">
            <button
              type="button"
              className="aera-hero-top-link"
              onClick={() => heroStageRef.current?.replay?.()}
            >
              {lang === "ja" ? "再生 ↺" : "Replay ↺"}
            </button>
            <a href="/aera/studio/" className="aera-hero-top-link">
              {t.nav.studio} ›
            </a>
            <button
              type="button"
              className="aera-hero-top-lang"
              onClick={() => setLang((prev) => (prev === "ja" ? "en" : "ja"))}
            >
              {lang === "ja" ? "EN" : "日本語"}
            </button>
          </div>

          <div className="aera-hero-theater">
            <div ref={heroWordmarkRef} className="aera-hero-wordmark" aria-hidden="true" />

            <div ref={heroCanvasRef} className="aera-hero-canvas" aria-label="Aera 1 3D Hardware Hero" />
          </div>

          <div className="aera-hero-footer">
            <div className="aera-hero-headline-col aera-hero-anim">
              <p className="aera-hero-model">{t.hero.eyebrow}</p>
              <h1 className="aera-hero-title">{t.hero.headline}</h1>
            </div>

            <div className="aera-hero-cta-col aera-hero-anim">
              <div className="aera-price-capsule">
                <span className="aera-price-text">{t.hero.pricePill}</span>
                <button type="button" className="aera-buy-pill" onClick={openOrderModal}>
                  {t.hero.ctaPrimary}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 2: HIGHLIGHTS CINEMA CAROUSEL ================= */}
        <section id="highlights" ref={highlightsSectionRef} className="aera-highlights">
          <div className="aera-container">
            <div className="aera-hl-head" data-aera-reveal>
              <h2 className="aera-hl-heading">{t.highlights.heading}</h2>
              <a href="/aera/studio/" className="aera-hl-watch">
                <span>{t.highlights.watchLink}</span>
                <svg className="aera-hl-watch-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M8.3 6.8L13.4 10L8.3 13.2V6.8Z" fill="currentColor" />
                </svg>
              </a>
            </div>
          </div>

          <div
            ref={highlightsTrackRef}
            className="aera-hl-track"
            onScroll={onHighlightsScroll}
          >
            {t.highlights.items.map((item) => (
              <article key={item.id} className="aera-hl-card">
                <img
                  src={HIGHLIGHT_IMAGES[item.id]}
                  alt={item.tag}
                  className="aera-hl-media"
                  loading="lazy"
                  decoding="async"
                />
                {item.id === "camera-macro" && (
                  <div ref={hlCameraCanvasRef} className="aera-hl-live-canvas" aria-hidden="true" />
                )}
                <div className="aera-hl-scrim" aria-hidden="true" />
                <div className="aera-hl-caption-wrap">
                  <h3 className="aera-hl-caption">{item.caption}</h3>
                </div>
              </article>
            ))}
          </div>

          <div className="aera-hl-nav">
            <div className="aera-hl-pill" role="tablist" aria-label="Highlights pagination">
              {t.highlights.items.map((item, idx) => {
                const isActive = activeHighlight === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`aera-hl-dot ${isActive ? "is-active" : ""}`}
                    onClick={() => scrollHighlightTo(idx)}
                    aria-label={item.tag}
                  >
                    {isActive && (
                      <span
                        key={`${idx}-${hlCycleKey}-${hlPlaying ? "play" : "pause"}`}
                        className={`aera-hl-dot-fill ${hlPlaying ? "is-playing" : "is-paused"}`}
                        style={{ animationDuration: `${HIGHLIGHT_AUTOPLAY_MS}ms` }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="aera-hl-playbtn"
              onClick={() => setHlPlaying((p) => !p)}
              aria-label={hlPlaying ? "Pause slideshow" : "Play slideshow"}
              aria-pressed={!hlPlaying}
            >
              {hlPlaying ? (
                <svg viewBox="0 0 18 18" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <rect x="3.5" y="2.5" width="3.6" height="13" rx="1.2" />
                  <rect x="10.9" y="2.5" width="3.6" height="13" rx="1.2" />
                </svg>
              ) : (
                <svg viewBox="0 0 18 18" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M5 3.1L14.8 9L5 14.9V3.1Z" />
                </svg>
              )}
            </button>
          </div>
        </section>

        {/* ================= SECTION 3: CLOSER LOOK INTERACTIVE DESIGN EXPLORER ================= */}
        <section id="finishes" className="aera-closer">
          <div className="aera-container">
            <div className="aera-closer-head" data-aera-reveal>
              <p className="aera-closer-eyebrow">{t.closerLook.eyebrow}</p>
              <h2 className="aera-closer-heading">{t.closerLook.heading}</h2>
            </div>

            <div className="aera-closer-stage" data-aera-reveal>
              <div ref={closerLookCanvasRef} className="aera-closer-canvas" />

              {activeFeature !== null && (
                <button
                  type="button"
                  className="aera-closer-close"
                  onClick={() => setActiveFeature(null)}
                  aria-label={t.closerLook.closeLabel}
                >
                  <svg viewBox="0 0 18 18" width="15" height="15" fill="none" aria-hidden="true">
                    <path
                      d="M4.2 4.2L13.8 13.8M13.8 4.2L4.2 13.8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}

              <div className="aera-closer-left">
                {(() => {
                  const featureList = t.closerLook.features;
                  const activeIndex = activeFeature
                    ? featureList.findIndex((item) => item.id === activeFeature)
                    : -1;
                  const stepFeature = (delta: -1 | 1) => {
                    if (activeIndex < 0) return;
                    const nextIdx = activeIndex + delta;
                    if (nextIdx < 0 || nextIdx >= featureList.length) return;
                    setActiveFeature(featureList[nextIdx].id);
                  };

                  return (
                    <>
                      <div className={`aera-closer-stepper ${activeFeature ? "" : "is-hidden"}`}>
                        <button
                          type="button"
                          className="aera-closer-step-btn"
                          onClick={() => stepFeature(-1)}
                          disabled={activeIndex <= 0}
                          aria-label={t.closerLook.prevLabel}
                        >
                          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
                            <path
                              d="M3.5 10L8 5.5L12.5 10"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="aera-closer-step-btn"
                          onClick={() => stepFeature(1)}
                          disabled={activeIndex < 0 || activeIndex >= featureList.length - 1}
                          aria-label={t.closerLook.nextLabel}
                        >
                          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
                            <path
                              d="M3.5 6L8 10.5L12.5 6"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>

                      <div className="aera-closer-list" role="region" aria-label={t.closerLook.heading}>
                        {featureList.map((feat) => {
                          const isOpen = activeFeature === feat.id;
                          if (isOpen) {
                            return (
                              <div key={feat.id} className="aera-closer-detail">
                                <p>
                                  <strong>{feat.lead}</strong> {feat.body}
                                </p>
                                {feat.id === "colors" && (
                                  <>
                                    <div
                                      className="aera-closer-color-row"
                                      role="radiogroup"
                                      aria-label={feat.label}
                                    >
                                      {FINISHES.map((f) => {
                                        const selected = f.id === finish;
                                        return (
                                          <button
                                            key={f.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            className={`aera-closer-color-btn ${selected ? "is-active" : ""}`}
                                            onClick={() => setFinish(f.id)}
                                          >
                                            <span
                                              className="aera-swatch-dot"
                                              style={{ background: f.swatch }}
                                            />
                                            <span>{lang === "ja" ? f.nameJa : f.nameEn}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <p className="aera-closer-color-note">
                                      {FINISH_DESCRIPTIONS[finish][lang]}
                                    </p>
                                  </>
                                )}
                              </div>
                            );
                          }

                          return (
                            <button
                              key={feat.id}
                              type="button"
                              className="aera-closer-pill"
                              onClick={() => setActiveFeature(feat.id)}
                            >
                              {feat.id === "colors" ? (
                                <span
                                  className="aera-closer-swatch-ring"
                                  style={{ background: currentFinishSpec.swatch }}
                                  aria-hidden="true"
                                />
                              ) : (
                                <span className="aera-closer-plus" aria-hidden="true">
                                  <svg viewBox="0 0 14 14" width="11" height="11" fill="none">
                                    <path
                                      d="M7 2.5V11.5M2.5 7H11.5"
                                      stroke="currentColor"
                                      strokeWidth="1.75"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </span>
                              )}
                              <span>{feat.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>

              <div
                className={`aera-closer-snapbar ${activeFeature && activeFeature !== "colors" ? "is-muted" : ""}`}
                role="group"
                aria-label={t.closerLook.dragHint}
              >
                {SNAP_VIEWS.map((view) => {
                  const isActive = activeSnapView === view && activeFeature === null;
                  return (
                    <button
                      key={view}
                      type="button"
                      className={`aera-closer-snapbtn ${isActive ? "is-active" : ""}`}
                      onClick={() => {
                        setActiveFeature(null);
                        setActiveSnapView(view);
                        closerLookStageRef.current?.setSnapView(view);
                      }}
                    >
                      {t.closerLook.snapViews[view]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 5: FULL-BLEED CAMERA CHAPTER + VARIABLE APERTURE ================= */}
        <section id="camera" className="aera-camera-chapter">
          {/* Full-bleed edge-to-edge macro lens opener */}
          <div className="aera-cam-bleed">
            <img
              src={hlCameraMacroUrl}
              alt=""
              className="aera-cam-bleed-img"
              loading="lazy"
              decoding="async"
              aria-hidden="true"
            />
            <div className="aera-cam-bleed-vignette" aria-hidden="true" />
            <div className="aera-cam-bleed-copy">
              <p className="aera-kicker">{t.cameraHero.kicker}</p>
              <h2 className="aera-mega-title">{t.cameraHero.heading}</h2>
            </div>
          </div>

          {/* Interactive Variable Aperture Photo Showcase (Apple Yellow pill selector) */}
          <div className="aera-aperture-band">
            <div className="aera-container">
              <p className="aera-twotone-copy" data-aera-reveal>
                {t.cameraHero.introBefore}
                <strong>{t.cameraHero.introStrong}</strong>
                {t.cameraHero.introAfter}
              </p>

              <div className="aera-aperture-frame" data-aera-reveal>
                <img
                  src={apertureSceneUrl}
                  alt="Variable aperture studio portrait"
                  className="aera-aperture-photo"
                  loading="lazy"
                  decoding="async"
                  style={{
                    transform: `scale(${currentAperture.scale})`,
                    filter: `brightness(${currentAperture.brightness}) contrast(${currentAperture.contrast})`,
                  }}
                />
                <div
                  className="aera-aperture-vignette"
                  style={{ opacity: currentAperture.vignette }}
                  aria-hidden="true"
                />
              </div>

              <div className="aera-aperture-bar" role="tablist" aria-label="Aperture stop">
                {APERTURE_MODES.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={apertureIdx === idx}
                    className={`aera-aperture-tab ${apertureIdx === idx ? "is-active" : ""}`}
                    onClick={() => setApertureIdx(idx)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <p className="aera-aperture-caption">
                <strong className="aera-yellow">{currentAperture.lead[lang]}</strong>{" "}
                {currentAperture.body[lang]}
              </p>
            </div>
          </div>

          {/* "コントロールがさえわたる。" Horizontal Photographic Cards + Bottom-Right Arrows */}
          <div className="aera-controls-band">
            <div className="aera-container">
              <h3 className="aera-hl-heading aera-controls-heading" data-aera-reveal>
                {t.controls.heading}
              </h3>
            </div>

            <div ref={controlsTrackRef} className="aera-controls-track">
              {t.controls.cards.map((card) => (
                <article key={card.id} className="aera-ctrl-card">
                  <div className="aera-ctrl-media-wrap">
                    <img
                      src={CONTROL_IMAGES[card.id]}
                      alt={card.strong}
                      className="aera-ctrl-media"
                      loading="lazy"
                      decoding="async"
                    />

                    {/* Authentic Apple floating camera UI indicators */}
                    {card.badge === "icons" && (
                      <div className="aera-ctrl-icon-stack" aria-hidden="true">
                        <span>
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <circle cx="12" cy="12" r="8.5" />
                            <path d="M12 3.5L15 10.5M20.5 12L13.5 15M12 20.5L9 13.5M3.5 12L10.5 9" />
                          </svg>
                        </span>
                        <span>
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <circle cx="12" cy="12" r="8" strokeDasharray="2 2.2" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                        </span>
                        <span>
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <circle cx="12" cy="12" r="3.5" />
                            <path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.4 6.4l1.4 1.4M16.2 16.2l1.4 1.4" />
                          </svg>
                        </span>
                        <span>
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <path d="M4 18c2.5 0 3.5-8 6-8s3 4 5 4 3-6 5-6v10H4z" />
                          </svg>
                        </span>
                      </div>
                    )}

                    {card.badge === "tone" && (
                      <div className="aera-ctrl-tone-hud" aria-hidden="true">
                        <div className="aera-ctrl-tone-circle">
                          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                            <circle cx="12" cy="8.5" r="3.5" />
                            <path d="M5.5 19c1-3.4 3.5-5 6.5-5s5.5 1.6 6.5 5H5.5z" />
                          </svg>
                        </div>
                        <span className="aera-ctrl-tone-label">{card.badgeLabel}</span>
                        <div className="aera-ctrl-ticks">
                          {Array.from({ length: 11 }).map((_, idx) => (
                            <i key={idx} className={idx === 5 ? "is-mid" : ""} />
                          ))}
                        </div>
                      </div>
                    )}

                    {card.badge === "night" && (
                      <div className="aera-ctrl-night-pill" aria-hidden="true">
                        {card.badgeLabel}
                      </div>
                    )}
                  </div>

                  <p className="aera-ctrl-caption">
                    <strong>{card.strong}</strong> {card.body}
                  </p>
                </article>
              ))}
            </div>

            <div className="aera-container">
              <div className="aera-controls-arrows">
                <button
                  type="button"
                  className="aera-ctrl-arrow"
                  onClick={() => nudgeControls(-1)}
                  aria-label="Previous camera control"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="aera-ctrl-arrow"
                  onClick={() => nudgeControls(1)}
                  aria-label="Next camera control"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 6: AERA A1 SILICON FULL-BLEED + 3-COLUMN ICON ROW ================= */}
        <section id="silicon" className="aera-silicon-section">
          <div className="aera-silicon-hero">
            <img
              src={aeraA1DieUrl}
              alt="Aera A1 2nm Silicon Die Macro"
              className="aera-silicon-die-img"
              loading="lazy"
              decoding="async"
            />
            <div className="aera-silicon-fade" aria-hidden="true" />
          </div>

          <div className="aera-container">
            <div className="aera-silicon-head" data-aera-reveal>
              <p className="aera-kicker">{t.silicon.kicker}</p>
              <h2 className="aera-mega-title">{t.silicon.heading}</h2>
              <p className="aera-silicon-body">{t.silicon.body}</p>
            </div>

            {/* Authentic Apple 3-column borderless icon spec row */}
            <div className="aera-pillars" data-aera-stagger>
              {t.silicon.pillars.map((pillar) => (
                <div key={pillar.title} className="aera-pillar">
                  <div className="aera-pillar-icon" aria-hidden="true">
                    {pillar.icon === "sparkle" && (
                      <svg viewBox="0 0 40 40" width="38" height="38" fill="currentColor">
                        <path d="M20 4L23.2 15.8L35 19L23.2 22.2L20 34L16.8 22.2L5 19L16.8 15.8L20 4Z" />
                        <path d="M31 4L32.1 7.9L36 9L32.1 10.1L31 14L29.9 10.1L26 9L29.9 7.9L31 4Z" opacity="0.85" />
                      </svg>
                    )}
                    {pillar.icon === "package" && (
                      <div className="aera-chip-badge">
                        <strong>A1</strong>
                        <span>2nm</span>
                      </div>
                    )}
                    {pillar.icon === "modem" && (
                      <div className="aera-chip-badge">
                        <strong>A1</strong>
                        <span>RF</span>
                      </div>
                    )}
                  </div>
                  <h3>{pillar.title}</h3>
                  <span className="aera-pillar-rule" aria-hidden="true" />
                  <p>{pillar.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= SECTION 7: VAPOR CHAMBER HORIZONTAL SHOWCASE ================= */}
        <section className="aera-vapor-section">
          <div className="aera-container">
            <h2 className="aera-mega-title aera-vapor-heading" data-aera-reveal>
              {t.vapor.heading}
            </h2>
          </div>

          <div className="aera-vapor-stage">
            <img
              src={vaporStudioUrl}
              alt="Aera 1 running pro audio studio with ultra-thin vapor cooling"
              className="aera-vapor-img"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="aera-container">
            <p className="aera-twotone-copy" data-aera-reveal>
              {t.vapor.bodyBefore}
              <strong>{t.vapor.bodyStrong}</strong>
              {t.vapor.bodyAfter}
            </p>
          </div>
        </section>

        {/* ================= SECTION 8: BATTERY & PRO-LEVEL FAST CHARGING ================= */}
        <section className="aera-battery-section">
          <div className="aera-container">
            <div className="aera-battery-top" data-aera-reveal>
              <div className="aera-battery-stat">
                <span className="aera-stat-kicker">{t.battery.topLabel}</span>
                <strong>{t.battery.heroMetric}</strong>
                <span className="aera-stat-sub">{t.battery.subLabel}</span>
              </div>
              <p className="aera-twotone-copy aera-twotone-copy--left">
                {t.battery.pBefore}
                <strong>{t.battery.pStrong}</strong>
                {t.battery.pAfter}
              </p>
            </div>

            {/* Single large charcoal charging card with Apple green lightning bolt */}
            <div className="aera-charge-card" data-aera-reveal>
              <div className="aera-charge-bolt" aria-hidden="true">
                <svg viewBox="0 0 36 52" width="38" height="54" fill="currentColor">
                  <path d="M22.8 1.5L3.4 28.4C2.6 29.5 3.4 31 4.8 31H17.4L13.1 49.4C12.7 51.1 14.9 52.1 16 50.6L33.8 24.4C34.6 23.3 33.8 21.8 32.4 21.8H19.8L25.6 3.5C26.1 1.8 23.9 0.2 22.8 1.5Z" />
                </svg>
              </div>
              <h3 className="aera-charge-heading">{t.battery.chargeHeading}</h3>

              <div className="aera-charge-cols">
                <p className="aera-twotone-copy aera-twotone-copy--left">
                  {t.battery.chargePBefore}
                  <strong>{t.battery.chargePStrong}</strong>
                  {t.battery.chargePAfter}
                </p>
                <div className="aera-battery-stat">
                  <span className="aera-stat-kicker">{t.battery.chargeMetricTop}</span>
                  <strong className="aera-charge-metric">{t.battery.chargeMetric}</strong>
                  <span className="aera-stat-sub">{t.battery.chargeMetricSub}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 9: ULTIMATE UPGRADE & MODEL COMPARISON ================= */}
        <section id="upgrade" className="aera-upgrade-section">
          <div className="aera-container">
            <div className="aera-upgrade-head" data-aera-reveal>
              <p className="aera-kicker">{t.upgrade.kicker}</p>
              <h2 className="aera-mega-title">{t.upgrade.heading}</h2>
              <p className="aera-twotone-copy">
                {t.upgrade.p1Before}
                <strong>{t.upgrade.p1Strong}</strong>
                {t.upgrade.p1Mid}
                <strong>{t.upgrade.p2Strong}</strong>
                {t.upgrade.p2After}
              </p>
            </div>

            <div className="aera-upgrade-divider" aria-hidden="true" />

            <div className="aera-compare-box" data-aera-reveal>
              <label htmlFor="aera-compare-select" className="aera-compare-label">
                {t.upgrade.compareLabel}
              </label>
              <div className="aera-select-wrap">
                <select
                  id="aera-compare-select"
                  className="aera-compare-select"
                  value={compareId}
                  onChange={(e) => setCompareId(e.target.value as (typeof COMPARE_MODELS)[number]["id"])}
                >
                  {COMPARE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {lang === "ja" ? m.labelJa : m.labelEn}
                    </option>
                  ))}
                </select>
                <svg className="aera-select-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
                  <path d="M3.5 6L8 10.5L12.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              <div className="aera-compare-metrics">
                <div className="aera-compare-item">
                  <span>{lang === "ja" ? currentCompare.batteryTopJa : currentCompare.batteryTopEn}</span>
                  <strong>{lang === "ja" ? currentCompare.batteryValJa : currentCompare.batteryValEn}</strong>
                  <small>{lang === "ja" ? currentCompare.batterySubJa : currentCompare.batterySubEn}</small>
                </div>
                <div className="aera-compare-item">
                  <span>{t.upgrade.cpuTop}</span>
                  <strong>{lang === "ja" ? currentCompare.cpuValJa : currentCompare.cpuValEn}</strong>
                  <small>{t.upgrade.cpuSub}</small>
                </div>
                <div className="aera-compare-item">
                  <span>{t.upgrade.gpuTop}</span>
                  <strong>{lang === "ja" ? currentCompare.gpuValJa : currentCompare.gpuValEn}</strong>
                  <small>{t.upgrade.gpuSub}</small>
                </div>
              </div>
            </div>
          </div>

          <div className="aera-upgrade-crown" aria-hidden="true">
            <img src={HIGHLIGHT_IMAGES["display-island"]} alt="" loading="lazy" decoding="async" />
          </div>
        </section>

        {/* ================= SECTION 10: TECH SPECS & FOOTER ================= */}
        <section id="specs" className="aera-specs">
          <div className="aera-container">
            <div className="aera-specs-head" data-aera-reveal>
              <h2 className="aera-hl-heading">{t.specs.heading}</h2>
              <button type="button" className="aera-buy-pill aera-buy-pill--lg" onClick={openOrderModal}>
                {t.hero.ctaPrimary}
              </button>
            </div>

            <dl className="aera-specs-table" data-aera-reveal>
              {t.specs.rows.map((row) => (
                <div key={row.k} className="aera-spec-row">
                  <dt>{row.k}</dt>
                  <dd>{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="aera-footer">
        <div className="aera-container">
          <p className="aera-footer-note">{t.footer.note}</p>
          <div className="aera-footer-links">
            <a href="/aera/studio/">{t.footer.studioLink} ›</a>
            <a href="/">{t.footer.galleryLink} ›</a>
          </div>
        </div>
      </footer>

      {/* ================= PRE-ORDER CONFIGURATOR MODAL ================= */}
      {modalOpen && (
        <div
          className="aera-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="aera-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="aera-modal-card">
            <div className="aera-modal-head">
              <div>
                <h2 id="aera-modal-title">{t.modal.title}</h2>
                <p>{t.modal.subtitle}</p>
              </div>
              <button
                type="button"
                className="aera-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label={t.modal.close}
              >
                ✕
              </button>
            </div>

            {orderConfirmed ? (
              <div className="aera-modal-confirmed">
                <div className="aera-confirmed-badge" aria-hidden="true">✓</div>
                <h3>{t.modal.confirmedTitle}</h3>
                <p className="aera-confirmed-summary">
                  Aera 1 · {lang === "ja" ? currentFinishSpec.nameJa : currentFinishSpec.nameEn} ·{" "}
                  {currentStorage.label} —{" "}
                  <strong>{lang === "ja" ? currentStorage.priceJa : currentStorage.priceEn}</strong>
                </p>
                <p className="aera-confirmed-note">{t.modal.confirmedBody}</p>
                <div className="aera-confirmed-actions">
                  <button
                    type="button"
                    className="aera-btn-secondary"
                    onClick={() => setOrderConfirmed(false)}
                  >
                    {t.modal.reset}
                  </button>
                  <button type="button" className="aera-buy-pill" onClick={() => setModalOpen(false)}>
                    {t.modal.close}
                  </button>
                </div>
              </div>
            ) : (
              <div className="aera-modal-body">
                <div className="aera-config-group">
                  <label className="aera-config-label">{t.modal.finishLabel}</label>
                  <div className="aera-config-finishes">
                    {FINISHES.map((f) => {
                      const active = f.id === finish;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          className={`aera-config-tile ${active ? "is-active" : ""}`}
                          onClick={() => setFinish(f.id)}
                        >
                          <span className="aera-swatch-dot" style={{ background: f.swatch }} />
                          <span>{lang === "ja" ? f.nameJa : f.nameEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="aera-config-group">
                  <label className="aera-config-label">{t.modal.storageLabel}</label>
                  <div className="aera-config-storages">
                    {STORAGE_OPTIONS.map((opt) => {
                      const active = opt.id === storageId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`aera-storage-tile ${active ? "is-active" : ""}`}
                          onClick={() => setStorageId(opt.id)}
                        >
                          <strong>{opt.label}</strong>
                          <span>{lang === "ja" ? opt.priceJa : opt.priceEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="aera-modal-summary">
                  <div>
                    <div className="aera-summary-price">
                      {lang === "ja" ? currentStorage.priceJa : currentStorage.priceEn}
                    </div>
                    <div className="aera-summary-monthly">
                      {lang === "ja" ? currentStorage.monthlyJa : currentStorage.monthlyEn}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="aera-buy-pill aera-buy-pill--lg"
                    onClick={() => setOrderConfirmed(true)}
                  >
                    {t.modal.confirmBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
