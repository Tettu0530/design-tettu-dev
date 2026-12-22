/**
 * Linear-inspired navigation mega-menu controller:
 * - Sliding active pill behind top-level nav items
 * - Directional left/right horizontal slide transitions between submenu panels
 * - Smooth height morphing, hover-intent grace period, and full keyboard support
 */

const header = document.querySelector<HTMLElement>("[data-unfino-header]");

if (header) {
  const nav = header.querySelector<HTMLElement>("[data-nav-bar]");
  const pill = header.querySelector<HTMLElement>("[data-nav-pill]");
  const navItems = [...header.querySelectorAll<HTMLElement>("[data-nav-item]")];
  const triggers = [...header.querySelectorAll<HTMLButtonElement>("[data-menu-trigger]")];
  const shellWrap = header.querySelector<HTMLElement>("[data-mega-wrap]");
  const viewport = header.querySelector<HTMLElement>("[data-mega-viewport]");
  const panels = [...header.querySelectorAll<HTMLElement>("[data-mega-panel]")];

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = (): boolean => reducedMotionQuery.matches;

  let activeIdx: number | null = null;
  let closeTimer: number | null = null;
  let exitTimer: number | null = null;

  const cancelClose = (): void => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
  };

  const movePillTo = (el: HTMLElement | null): void => {
    if (!nav || !pill) return;
    if (!el) {
      pill.style.opacity = "0";
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    pill.style.width = `${elRect.width}px`;
    pill.style.transform = `translate3d(${elRect.left - navRect.left}px, 0, 0)`;
    pill.style.opacity = "1";
  };

  const syncHeight = (panel: HTMLElement): void => {
    if (!viewport) return;
    const h = panel.scrollHeight;
    if (h > 0) viewport.style.height = `${h}px`;
  };

  const openPanel = (idx: number): void => {
    cancelClose();
    if (!shellWrap || !viewport) return;
    const nextPanel = panels[idx];
    const trigger = triggers[idx];
    if (!nextPanel || !trigger) return;

    const prevIdx = activeIdx;
    const wasOpen = prevIdx !== null;

    if (prevIdx === idx) {
      movePillTo(trigger);
      return;
    }

    if (exitTimer !== null) {
      window.clearTimeout(exitTimer);
      exitTimer = null;
    }

    // Clear stale states on all other panels
    panels.forEach((p, i) => {
      if (i !== prevIdx && i !== idx) {
        p.dataset.state = "hidden";
        p.setAttribute("aria-hidden", "true");
      }
    });

    if (wasOpen && prevIdx !== null && !reduced()) {
      const goingRight = idx > prevIdx;
      const prevPanel = panels[prevIdx];
      if (prevPanel) {
        prevPanel.dataset.state = goingRight ? "exit-left" : "exit-right";
        prevPanel.setAttribute("aria-hidden", "true");
      }
      // Force fresh animation restart on the incoming panel
      nextPanel.dataset.state = "hidden";
      void nextPanel.offsetWidth;
      nextPanel.dataset.state = goingRight ? "enter-right" : "enter-left";
      nextPanel.setAttribute("aria-hidden", "false");

      exitTimer = window.setTimeout(() => {
        exitTimer = null;
        if (prevPanel && activeIdx !== prevIdx) {
          prevPanel.dataset.state = "hidden";
        }
      }, 270);
    } else {
      if (prevIdx !== null && panels[prevIdx]) {
        panels[prevIdx]!.dataset.state = "hidden";
        panels[prevIdx]!.setAttribute("aria-hidden", "true");
      }
      nextPanel.dataset.state = "active";
      nextPanel.setAttribute("aria-hidden", "false");
    }

    activeIdx = idx;
    triggers.forEach((btn, i) => {
      const on = i === idx;
      btn.setAttribute("aria-expanded", String(on));
      btn.classList.toggle("is-active", on);
    });

    shellWrap.dataset.open = "true";
    shellWrap.setAttribute("aria-hidden", "false");
    syncHeight(nextPanel);
    movePillTo(trigger);
  };

  const closeMenu = (resetPill = true): void => {
    cancelClose();
    if (exitTimer !== null) {
      window.clearTimeout(exitTimer);
      exitTimer = null;
    }
    if (activeIdx !== null) {
      activeIdx = null;
      triggers.forEach((btn) => {
        btn.setAttribute("aria-expanded", "false");
        btn.classList.remove("is-active");
      });
      if (shellWrap) {
        shellWrap.dataset.open = "false";
        shellWrap.setAttribute("aria-hidden", "true");
      }
      panels.forEach((p) => {
        p.dataset.state = "hidden";
        p.setAttribute("aria-hidden", "true");
      });
    }
    if (resetPill) movePillTo(null);
  };

  const scheduleClose = (): void => {
    cancelClose();
    closeTimer = window.setTimeout(() => closeMenu(true), 150);
  };

  // Top-level hover & click wiring
  navItems.forEach((item) => {
    const triggerIdx = item.dataset.menuTrigger !== undefined ? Number(item.dataset.menuTrigger) : null;

    item.addEventListener("pointerenter", (e) => {
      if ((e as PointerEvent).pointerType !== "mouse") return;
      cancelClose();
      movePillTo(item);
      if (triggerIdx !== null) {
        openPanel(triggerIdx);
      } else {
        closeMenu(false);
      }
    });

    item.addEventListener("focus", () => {
      movePillTo(item);
    });

    if (triggerIdx !== null) {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        if (activeIdx === triggerIdx) {
          closeMenu(false);
        } else {
          openPanel(triggerIdx);
        }
      });

      item.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          const next = (triggerIdx + 1) % triggers.length;
          triggers[next]?.focus();
          openPanel(next);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          const prev = (triggerIdx - 1 + triggers.length) % triggers.length;
          triggers[prev]?.focus();
          openPanel(prev);
        } else if (e.key === "ArrowDown" && activeIdx === triggerIdx) {
          e.preventDefault();
          panels[triggerIdx]?.querySelector<HTMLElement>("a")?.focus();
        }
      });
    }
  });

  nav?.addEventListener("pointerleave", (e) => {
    if ((e as PointerEvent).pointerType !== "mouse") return;
    if (activeIdx !== null) {
      scheduleClose();
    } else {
      movePillTo(null);
    }
  });

  shellWrap?.addEventListener("pointerenter", (e) => {
    if ((e as PointerEvent).pointerType !== "mouse") return;
    cancelClose();
  });

  shellWrap?.addEventListener("pointerleave", (e) => {
    if ((e as PointerEvent).pointerType !== "mouse") return;
    scheduleClose();
  });

  // Submenu link clicks: close cleanly and optionally switch the live dashboard view
  shellWrap?.addEventListener("click", (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!link) return;
    const view = link.dataset.openView;
    closeMenu(true);
    if (view) {
      window.dispatchEvent(new CustomEvent("unfino:view", { detail: view }));
    }
  });

  document.addEventListener("click", (e) => {
    if (activeIdx === null) return;
    if (!header.contains(e.target as Node)) closeMenu(true);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeIdx !== null) {
      const returnTrigger = triggers[activeIdx];
      closeMenu(true);
      returnTrigger?.focus();
    }
  });

  window.addEventListener(
    "resize",
    () => {
      if (activeIdx !== null) {
        const panel = panels[activeIdx];
        const trigger = triggers[activeIdx];
        if (panel) syncHeight(panel);
        if (trigger) movePillTo(trigger);
      }
    },
    { passive: true },
  );
}
