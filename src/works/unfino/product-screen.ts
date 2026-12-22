/** Product screen behaviour: views, filters, flow inspection, evidence preview, approvals, undo, activity Q&A and keyboard shortcuts. */
import { CASES, type AccountId, type Case } from "./cases";
import {
  animateRollValues,
  bindEvidenceThread,
  bindPointerSurface,
  captureRollValues,
  prefersReducedMotion,
} from "./detent";
import {
  findCase,
  initialState,
  matchedCases,
  openExceptions,
  renderApp,
  type AppState,
  type MotionCue,
  type ReconFilter,
  type ViewId,
} from "./render";

const app = document.getElementById("app");
const statusEl = document.getElementById("status");

if (app) {
  let state: AppState = initialState();
  let thinkTimer: number | null = null;
  let thinkStepTimer: number | null = null;

  bindPointerSurface(app);
  bindEvidenceThread(app);

  const announce = (msg: string): void => {
    if (statusEl) statusEl.textContent = msg;
  };

  function clearThinking(): void {
    if (thinkTimer !== null) {
      window.clearTimeout(thinkTimer);
      thinkTimer = null;
    }
    if (thinkStepTimer !== null) {
      window.clearTimeout(thinkStepTimer);
      thinkStepTimer = null;
    }
    state.thinking = null;
  }

  function syncSelection(): void {
    const open = openExceptions(state);
    const matched = matchedCases(state);
    const visible = [...open, ...matched];
    if (state.selectedId && visible.some((c) => c.id === state.selectedId)) return;
    state.selectedId = open[0]?.id ?? matched[0]?.id ?? null;
  }

  function render(focusSelector?: string, cue: MotionCue | null = null): void {
    const prevRoll = captureRollValues(app!);
    state.motionCue = cue;
    app!.innerHTML = renderApp(state);
    state.motionCue = null;
    animateRollValues(app!, prevRoll);
    if (focusSelector) {
      app!.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
    }
  }

  function selectCase(id: string, focus = false): void {
    const c = findCase(id);
    if (!c) return;
    clearThinking();
    state.selectedId = c.id;
    state.selectedPart = null;
    state.openDoc = null;
    state.toast = null;
    render(focus ? `[data-case="${c.id}"]` : undefined);
    announce(`Showing ${c.who}: ${c.why}`);
  }

  function step(dir: 1 | -1, focusNav = false): void {
    if (state.view !== "review") return;
    const current = findCase(state.selectedId);
    const open = openExceptions(state);
    const matched = matchedCases(state);
    const isSettled = Boolean(current && (current.autoMatched || state.resolved.includes(current.id)));
    const list = isSettled ? matched : open;
    if (list.length < 2) return;
    const i = list.findIndex((c) => c.id === state.selectedId);
    const next = list[(i + dir + list.length) % list.length];
    if (!next) return;
    clearThinking();
    state.selectedId = next.id;
    state.selectedPart = null;
    state.openDoc = null;
    state.toast = null;
    render(focusNav ? `[data-nav="${dir === 1 ? "next" : "prev"}"]` : `[data-case="${next.id}"]`, {
      kind: dir === 1 ? "step-next" : "step-prev",
      targetId: next.id,
    });
    announce(`Showing ${next.who}: ${next.why}`);
  }

  function approveCase(id: string): void {
    const c = findCase(id);
    if (!c || c.autoMatched || state.resolved.includes(c.id)) return;
    clearThinking();
    state.resolved = [...state.resolved, c.id];
    state.selectedPart = null;
    state.openDoc = null;
    const toastMsg = c.entryId ? `${c.entryId} posted for ${c.who}` : `Payment held for ${c.who}`;
    state.toast = { text: toastMsg, undoId: c.id };

    if (state.view === "review") {
      const next = openExceptions(state)[0];
      state.selectedId = next ? next.id : null;
      render(next ? `[data-case="${next.id}"]` : "[data-reset], [data-view='review']", {
        kind: "approve",
        targetId: c.id,
      });
    } else {
      render(undefined, { kind: "approve", targetId: c.id });
    }
    const left = CASES.length - state.resolved.length;
    announce(`${toastMsg}. ${left ? `${left} left.` : "The queue is clear."}`);
  }

  function undoApprove(id: string): void {
    if (!state.resolved.includes(id)) return;
    clearThinking();
    state.resolved = state.resolved.filter((x) => x !== id);
    state.selectedId = id;
    state.selectedPart = null;
    state.openDoc = null;
    state.toast = null;
    render(`[data-case="${id}"]`, { kind: "step-prev", targetId: id });
    const c = findCase(id);
    if (c) announce(`Restored ${c.who} to Review.`);
  }

  function answerQuestion(c: Case, prompt: string): string {
    const preset = c.quickQuestions.find((qq) => qq.q.toLowerCase() === prompt.toLowerCase());
    if (preset) return preset.a;
    const q = prompt.toLowerCase();
    const docNames = Object.keys(c.docs);
    if (q.includes("fee") || q.includes("diff") || q.includes("why") || q.includes("variance")) {
      return `${c.summary} Verified against ${docNames.join(" and ")}.`;
    }
    if (q.includes("entry") || q.includes("debit") || q.includes("credit") || q.includes("account") || q.includes("je")) {
      return c.entry.length
        ? `${c.entryId ?? "Draft entry"} balances at $${c.entryTotal ?? c.amount} across ${c.entry.map((l) => `${l.code} ${l.account}`).join(", ")}.`
        : c.noEntry ?? "No ledger entry is queued for this item.";
    }
    if (q.includes("doc") || q.includes("evidence") || q.includes("receipt") || q.includes("proof") || q.includes("source")) {
      return `Attached sources for ${c.ref}: ${docNames.join(", ")}. Click any highlighted reference above to inspect the full extract.`;
    }
    return `Checked ${c.ref} (${c.who}, $${c.amount} on ${c.accountLabel}): ${c.note.text} (${c.note.status}). Backing sources: ${docNames.join(", ")}.`;
  }

  function submitQuestion(prompt: string): void {
    const trimmed = prompt.trim();
    const c = findCase(state.selectedId);
    if (!trimmed || !c || state.thinking) return;
    const reply = answerQuestion(c, trimmed);
    const prev = state.notes[c.id] ?? [];

    if (prefersReducedMotion()) {
      state.notes = {
        ...state.notes,
        [c.id]: [
          ...prev,
          { text: trimmed, time: "Just now", from: "you" },
          { text: reply, time: "Just now", from: "unfino" },
        ],
      };
      render(".ask-form input");
      announce(`Unfino replied on ${c.ref}.`);
      return;
    }

    const firstDoc = Object.keys(c.docs)[0] ?? "source ledger";
    state.notes = {
      ...state.notes,
      [c.id]: [...prev, { text: trimmed, time: "Just now", from: "you" }],
    };
    state.thinking = {
      caseId: c.id,
      lead: "Checking",
      detail: `${firstDoc} & ${c.ref}`,
      elapsed: "0.2s",
    };
    render();

    thinkStepTimer = window.setTimeout(() => {
      thinkStepTimer = null;
      if (state.thinking?.caseId !== c.id) return;
      state.thinking = {
        caseId: c.id,
        lead: "Verifying",
        detail: c.entryId ? `ledger balance for ${c.entryId}` : `${c.accountLabel} policy`,
        elapsed: "0.4s",
      };
      render();
    }, 240);

    thinkTimer = window.setTimeout(() => {
      thinkTimer = null;
      state.thinking = null;
      const cur = state.notes[c.id] ?? [];
      state.notes = {
        ...state.notes,
        [c.id]: [...cur, { text: reply, time: "Just now", from: "unfino" }],
      };
      render(".ask-form input", { kind: "reply", targetId: c.id });
      announce(`Unfino replied on ${c.ref}.`);
    }, 520);
  }

  function resetDemo(): void {
    clearThinking();
    state = initialState();
    render('[aria-current="true"]');
    announce("Demo reset.");
  }

  app.addEventListener("click", (e) => {
    const target = e.target as Element;

    const viewBtn = target.closest<HTMLElement>("[data-view]");
    if (viewBtn) {
      clearThinking();
      const v = viewBtn.dataset.view as ViewId;
      state.view = v;
      if (v === "review") state.accountFilter = "all";
      state.toast = null;
      syncSelection();
      render();
      announce(`Switched to ${v}.`);
      return;
    }

    const acctBtn = target.closest<HTMLElement>("[data-account]");
    if (acctBtn) {
      const a = acctBtn.dataset.account as "all" | AccountId;
      state.accountFilter = state.accountFilter === a ? "all" : a;
      state.selectedPart = null;
      state.openDoc = null;
      state.toast = null;
      syncSelection();
      render();
      announce(state.accountFilter === "all" ? "Showing all accounts." : `Filtered by ${state.accountFilter}.`);
      return;
    }

    const jumpBtn = target.closest<HTMLElement>("[data-jump-case]");
    if (jumpBtn) {
      const id = jumpBtn.dataset.jumpCase ?? "";
      state.view = "review";
      state.accountFilter = "all";
      selectCase(id, true);
      return;
    }

    const jumpEvBtn = target.closest<HTMLElement>("[data-jump-ev]");
    if (jumpEvBtn) {
      const key = jumpEvBtn.dataset.jumpEv ?? "";
      state.view = "evidence";
      state.accountFilter = "all";
      state.selectedEvidenceKey = key;
      state.toast = null;
      render(`[data-ev-item="${key}"]`);
      announce("Opened source document in Evidence.");
      return;
    }

    const item = target.closest<HTMLElement>("[data-case]");
    if (item) {
      selectCase(item.dataset.case ?? "", true);
      return;
    }

    const nav = target.closest<HTMLElement>("[data-nav]");
    if (nav) {
      step(nav.dataset.nav === "next" ? 1 : -1, true);
      return;
    }

    const partBtn = target.closest<HTMLElement>("[data-part]");
    if (partBtn) {
      const idx = Number(partBtn.dataset.part);
      state.selectedPart = state.selectedPart === idx ? null : idx;
      render(`[data-part="${idx}"]`);
      return;
    }

    const docBtn = target.closest<HTMLElement>("[data-doc]");
    if (docBtn) {
      const key = docBtn.dataset.doc ?? "";
      state.openDoc = state.openDoc === key ? null : key;
      render(state.openDoc ? "[data-close-doc]" : undefined);
      if (state.openDoc) announce(`Opened evidence: ${key}`);
      return;
    }

    if (target.closest("[data-close-doc]")) {
      state.openDoc = null;
      render();
      return;
    }

    const askBtn = target.closest<HTMLElement>("[data-ask]");
    if (askBtn) {
      const c = findCase(state.selectedId);
      if (!c) return;
      const askedSet = new Set((state.notes[c.id] ?? []).filter((n) => n.from === "you").map((n) => n.text));
      const remaining = c.quickQuestions.filter((qq) => !askedSet.has(qq.q));
      const picked = remaining[Number(askBtn.dataset.ask)];
      if (picked) submitQuestion(picked.q);
      return;
    }

    const undoBtn = target.closest<HTMLElement>("[data-undo]");
    if (undoBtn) {
      undoApprove(undoBtn.dataset.undo ?? "");
      return;
    }

    const approveIdBtn = target.closest<HTMLElement>("[data-approve-id]");
    if (approveIdBtn) {
      approveCase(approveIdBtn.dataset.approveId ?? "");
      return;
    }

    if (target.closest("[data-approve]")) {
      if (state.selectedId) approveCase(state.selectedId);
      return;
    }

    const reconBtn = target.closest<HTMLElement>("[data-recon-filter]");
    if (reconBtn) {
      state.reconFilter = reconBtn.dataset.reconFilter as ReconFilter;
      render();
      return;
    }

    const jeBtn = target.closest<HTMLElement>("[data-journal]");
    if (jeBtn) {
      state.selectedJournalId = jeBtn.dataset.journal ?? null;
      render(`[data-journal="${state.selectedJournalId}"]`);
      return;
    }

    const evBtn = target.closest<HTMLElement>("[data-ev-item]");
    if (evBtn) {
      state.selectedEvidenceKey = evBtn.dataset.evItem ?? null;
      render(`[data-ev-item="${state.selectedEvidenceKey}"]`);
      return;
    }

    const taskBtn = target.closest<HTMLElement>("[data-task]");
    if (taskBtn) {
      const id = taskBtn.dataset.task ?? "";
      const nextDone = !state.checkedTasks[id];
      state.checkedTasks = { ...state.checkedTasks, [id]: nextDone };
      render(`[data-task="${id}"]`, nextDone ? { kind: "check", targetId: id } : null);
      return;
    }

    if (target.closest("[data-reset]")) {
      resetDemo();
    }
  });

  app.addEventListener("submit", (e) => {
    const form = (e.target as Element).closest<HTMLFormElement>("[data-ask-form]");
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector<HTMLInputElement>("input[name='q']");
    if (input) submitQuestion(input.value);
  });

  app.addEventListener("keydown", (e) => {
    const el = e.target as HTMLElement;
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable) {
      if (e.key === "Escape") el.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "Escape" && (state.openDoc || state.selectedPart !== null)) {
      e.preventDefault();
      state.openDoc = null;
      state.selectedPart = null;
      render();
    } else if (state.view === "review" && (e.key === "j" || e.key === "ArrowDown")) {
      e.preventDefault();
      step(1);
    } else if (state.view === "review" && (e.key === "k" || e.key === "ArrowUp")) {
      e.preventDefault();
      step(-1);
    } else if (state.view === "review" && (e.key === "a" || e.key === "A")) {
      const c = findCase(state.selectedId);
      if (c && !c.autoMatched && !state.resolved.includes(c.id)) {
        e.preventDefault();
        approveCase(c.id);
      }
    } else if ((e.key === "z" || e.key === "Z") && state.toast?.undoId) {
      e.preventDefault();
      undoApprove(state.toast.undoId);
    }
  });

  window.addEventListener("unfino:view", (e) => {
    const view = (e as CustomEvent<ViewId>).detail;
    if (!view) return;
    clearThinking();
    state.view = view;
    if (view === "review") state.accountFilter = "all";
    state.toast = null;
    syncSelection();
    render();
    announce(`Switched to ${view}.`);
  });
}
