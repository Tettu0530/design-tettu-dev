/**
 * Tactile & optical micro-interactions inspired by Detent UI:
 * - Mechanical digit-by-digit rolling numbers on live metric changes
 * - Restrained pointer-tracking specular sheen on dark obsidian cards
 * - Bidirectional evidence-to-breakdown cross-highlighting
 */

let reducedMotionQuery: MediaQueryList | null = null;
let reducedMotionValue = false;

export const prefersReducedMotion = (): boolean => {
  if (typeof window === "undefined") return false;
  if (!reducedMotionQuery) {
    reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionValue = reducedMotionQuery.matches;
    reducedMotionQuery.addEventListener("change", () => {
      reducedMotionValue = reducedMotionQuery!.matches;
    });
  }
  return reducedMotionValue;
};

export type RollSnapshot = Map<string, { text: string; num: number }>;

const parseNum = (s: string): number => {
  const n = Number(s.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/** Snapshot every `[data-roll-key]` readout before a re-render. */
export function captureRollValues(root: HTMLElement): RollSnapshot {
  const map: RollSnapshot = new Map();
  if (prefersReducedMotion()) return map;
  root.querySelectorAll<HTMLElement>("[data-roll-key]").forEach((el) => {
    const key = el.dataset.rollKey;
    if (!key) return;
    const text = (el.dataset.rollRaw ?? el.textContent ?? "").trim();
    map.set(key, { text, num: parseNum(text) });
  });
  return map;
}

/**
 * Animate changed characters in `[data-roll-key]` elements with a crisp vertical
 * mechanical slot-roll, then restore clean plain text once settled.
 */
export function animateRollValues(root: HTMLElement, prev: RollSnapshot): void {
  if (!prev.size || prefersReducedMotion()) return;

  root.querySelectorAll<HTMLElement>("[data-roll-key]").forEach((el) => {
    const key = el.dataset.rollKey;
    if (!key) return;
    const old = prev.get(key);
    const nextText = (el.textContent ?? "").trim();
    el.dataset.rollRaw = nextText;
    if (!old || old.text === nextText) return;

    const nextNum = parseNum(nextText);
    const dir = nextNum >= old.num ? "up" : "down";
    const oldChars = [...old.text];
    const nextChars = [...nextText];
    const lenDiff = nextChars.length - oldChars.length;

    const frag = document.createDocumentFragment();
    let changedIndex = 0;

    nextChars.forEach((ch, idx) => {
      const prevCh = oldChars[idx - lenDiff];
      const isDigit = /\d/.test(ch);
      if (isDigit && ch !== prevCh) {
        const slot = document.createElement("span");
        slot.className = `roll-slot roll-${dir}`;
        slot.style.setProperty("--roll-delay", `${Math.min(changedIndex * 22, 110)}ms`);

        const outEl = document.createElement("span");
        outEl.className = "roll-out";
        outEl.setAttribute("aria-hidden", "true");
        outEl.textContent = prevCh && /\d/.test(prevCh) ? prevCh : ch;

        const inEl = document.createElement("span");
        inEl.className = "roll-in";
        inEl.textContent = ch;

        slot.append(outEl, inEl);
        frag.append(slot);
        changedIndex += 1;
      } else {
        const plain = document.createElement("span");
        plain.textContent = ch;
        frag.append(plain);
      }
    });

    if (changedIndex === 0) return;
    el.textContent = "";
    el.append(frag);
    el.classList.add("is-rolling");

    window.setTimeout(() => {
      if (el.isConnected && el.dataset.rollRaw === nextText) {
        el.textContent = nextText;
        el.classList.remove("is-rolling");
      }
    }, 460);
  });
}

/**
 * Restrained pointer-following specular edge sheen on obsidian cards (`.flow-card`, `.panel-card`).
 * Mouse-only and rAF-throttled so scrolling and rendering stay completely free of jank.
 */
export function bindPointerSurface(root: HTMLElement): void {
  if (prefersReducedMotion()) return;
  let activeCard: HTMLElement | null = null;
  let activeRect: DOMRect | null = null;
  let raf = 0;
  let nextX = 0;
  let nextY = 0;

  const invalidateRect = (): void => {
    activeRect = null;
  };
  window.addEventListener("scroll", invalidateRect, { passive: true });
  window.addEventListener("resize", invalidateRect, { passive: true });

  const commit = (): void => {
    raf = 0;
    if (!activeCard || !activeCard.isConnected) return;
    activeRect ??= activeCard.getBoundingClientRect();
    activeCard.style.setProperty("--px", `${(nextX - activeRect.left).toFixed(1)}px`);
    activeCard.style.setProperty("--py", `${(nextY - activeRect.top).toFixed(1)}px`);
  };

  root.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const card = (e.target as Element | null)?.closest<HTMLElement>(".flow-card, .panel-card, .vs-stat");
      if (activeCard !== card) {
        activeCard?.classList.remove("is-lit");
        activeCard = card ?? null;
        activeRect = null;
        activeCard?.classList.add("is-lit");
      }
      if (!activeCard) return;
      nextX = e.clientX;
      nextY = e.clientY;
      if (!raf) raf = window.requestAnimationFrame(commit);
    },
    { passive: true },
  );

  root.addEventListener("pointerleave", () => {
    if (activeCard) {
      activeCard.classList.remove("is-lit");
      activeCard = null;
      activeRect = null;
    }
  });
}

/**
 * Bidirectional evidence thread:
 * - Hovering a Reconciliation breakdown segment illuminates its backing Evidence chips & attachments
 * - Hovering an Evidence chip or attachment illuminates every breakdown segment tied to that source
 */
export function bindEvidenceThread(root: HTMLElement): void {
  let currentKey: string | null = null;
  let linkedEls: HTMLElement[] = [];

  const apply = (docKey: string | null): void => {
    if (docKey === currentKey) return;
    currentKey = docKey;
    for (let i = 0; i < linkedEls.length; i++) {
      linkedEls[i].classList.remove("is-linked");
    }
    linkedEls = [];
    if (!docKey) return;

    const escaped = CSS.escape(docKey);
    const next = root.querySelectorAll<HTMLElement>(`[data-part-doc="${escaped}"], [data-doc="${escaped}"]`);
    for (let i = 0; i < next.length; i++) {
      const el = next[i];
      el.classList.add("is-linked");
      linkedEls.push(el);
    }
  };

  const docKeyFrom = (target: EventTarget | null): string | null => {
    const el = (target as Element | null)?.closest<HTMLElement>("[data-part-doc], [data-doc]");
    if (!el) return null;
    return el.dataset.partDoc ?? el.dataset.doc ?? null;
  };

  root.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    apply(docKeyFrom(e.target));
  });

  root.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse") return;
    const nextKey = docKeyFrom(e.relatedTarget);
    if (nextKey !== currentKey) apply(nextKey);
  });

  root.addEventListener("focusin", (e) => {
    apply(docKeyFrom(e.target));
  });

  root.addEventListener("focusout", (e) => {
    apply(docKeyFrom(e.relatedTarget));
  });
}
