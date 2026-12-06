/**
 * HTML for the product screen. Pure functions with no DOM access, so the same code
 * renders the first view at build time (Astro) and every update in the browser.
 */
import { ACCOUNTS, BASE_DONE, CASES, CLOSE_TASKS, type AccountId, type Case, type EvidenceDoc } from "./cases";
import { icon, mark, type IconName } from "./icons";

export type ViewId = "review" | "reconciliations" | "journal" | "evidence" | "checklist";
export type AccountFilter = "all" | AccountId;
export type ReconFilter = "all" | "open" | "matched";

export interface ActivityNote {
  text: string;
  time: string;
  from: "you" | "unfino";
}

export interface ThinkingState {
  caseId: string;
  lead: string;
  detail: string;
  elapsed: string;
}

export interface MotionCue {
  kind: "approve" | "step-next" | "step-prev" | "check" | "reply";
  targetId?: string;
}

export interface AppState {
  view: ViewId;
  accountFilter: AccountFilter;
  selectedId: string | null;
  resolved: string[];
  selectedPart: number | null;
  openDoc: string | null;
  notes: Record<string, ActivityNote[]>;
  checkedTasks: Record<string, boolean>;
  reconFilter: ReconFilter;
  selectedJournalId: string | null;
  selectedEvidenceKey: string | null;
  toast: { text: string; undoId?: string } | null;
  thinking: ThinkingState | null;
  motionCue: MotionCue | null;
}

export function initialState(): AppState {
  const checkedTasks: Record<string, boolean> = {};
  for (const t of CLOSE_TASKS) checkedTasks[t.id] = t.defaultDone;
  return {
    view: "review",
    accountFilter: "all",
    selectedId: CASES[0]?.id ?? null,
    resolved: [],
    selectedPart: null,
    openDoc: null,
    notes: {},
    checkedTasks,
    reconFilter: "all",
    selectedJournalId: CASES[0]?.entryId ?? "JE-1862",
    selectedEvidenceKey: "halden::remittance email",
    toast: null,
    thinking: null,
    motionCue: null,
  };
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

/** Keep document IDs such as "INV-1051" styled in crisp monospace on one line. */
const ids = (s: string): string => s.replace(/\b([A-Z]{2,4}-\d{3,4})\b/g, '<span class="nw mono">$1</span>');

const parseAmt = (s: string): number => {
  const n = Number(s.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const fmtUsd = (n: number): string =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const withInteractiveRefs = (s: string, openDoc: string | null): string =>
  ids(
    esc(s).replace(/\{([^}]+)\}/g, (_m, key: string) => {
      const active = openDoc === key ? ' aria-pressed="true"' : ' aria-pressed="false"';
      return `<button class="ref-btn" type="button" data-doc="${key}"${active}>${icon("file", 12)}<span>${key}</span></button>`;
    }),
  );

const ALL_CASES: Case[] = [...CASES, ...BASE_DONE];
const CASE_BY_ID = new Map<string, Case>(ALL_CASES.map((c) => [c.id, c]));

export function allCases(): Case[] {
  return ALL_CASES;
}

export function findCase(id: string | null): Case | undefined {
  if (!id) return undefined;
  return CASE_BY_ID.get(id);
}

export function openExceptions(state: AppState): Case[] {
  return CASES.filter(
    (c) => !state.resolved.includes(c.id) && (state.accountFilter === "all" || c.account === state.accountFilter),
  );
}

export function matchedCases(state: AppState): Case[] {
  const userResolved = state.resolved
    .slice()
    .reverse()
    .map((id) => CASES.find((c) => c.id === id))
    .filter((c): c is Case => !!c);
  return [...userResolved, ...BASE_DONE].filter(
    (c) => state.accountFilter === "all" || c.account === state.accountFilter,
  );
}

export function closeProgress(state: AppState): { pct: number; resolvedCount: number; totalCount: number } {
  const autoDone = BASE_DONE.length;
  const manualDone = CLOSE_TASKS.filter((t) => !t.linkedToQueue && state.checkedTasks[t.id]).length;
  const manualTotal = CLOSE_TASKS.filter((t) => !t.linkedToQueue).length;
  const totalWeight = autoDone + manualTotal + CASES.length;
  const doneWeight = autoDone + manualDone + state.resolved.length;
  const pct = Math.round((doneWeight / totalWeight) * 100);
  return { pct, resolvedCount: state.resolved.length, totalCount: CASES.length };
}

const NAV_ITEMS: [ViewId, IconName, string][] = [
  ["review", "inbox", "Review"],
  ["reconciliations", "match", "Reconciliations"],
  ["journal", "book", "Journal entries"],
  ["evidence", "clip", "Evidence"],
  ["checklist", "checklist", "Close checklist"],
];

function renderSidebar(state: AppState): string {
  const remainingAll = CASES.length - state.resolved.length;
  const { pct } = closeProgress(state);

  const navHtml = NAV_ITEMS.map(([id, ic, label]) => {
    const active = state.view === id && state.accountFilter === "all";
    const count =
      id === "review"
        ? `<span class="s-count${remainingAll === 0 ? " zero" : ""}" id="review-count" data-roll-key="review-count">${remainingAll}</span>`
        : "";
    return (
      `<button class="item${active ? " on" : ""}" type="button" data-view="${id}"${active ? ' aria-current="page"' : ""}>` +
      `<span class="l">${icon(ic, 15)}<span>${label}</span></span>${count}</button>`
    );
  }).join("");

  const accountsHtml = ACCOUNTS.map((a) => {
    const active = state.accountFilter === a.id;
    const acctOpen = CASES.filter((c) => c.account === a.id && !state.resolved.includes(c.id)).length;
    return (
      `<button class="item${active ? " on" : ""}" type="button" data-account="${a.id}" aria-pressed="${active}">` +
      `<span class="l">${icon(a.icon, 15)}<span>${a.label}</span></span>` +
      `<span class="s-sub mono">${acctOpen > 0 ? `<i class="acct-dot" aria-hidden="true"></i>` : ""}${a.suffix}</span></button>`
    );
  }).join("");

  return (
    `<nav class="app-side" aria-label="Unfino workspace">` +
    `<div class="org"><span class="org-mark" aria-hidden="true">N</span>` +
    `<div class="org-meta"><b>Northlane Inc.</b><span><i class="live-dot" aria-hidden="true"></i>Nov 2026 close</span></div></div>` +
    `<div class="side-nav">${navHtml}</div>` +
    `<div class="group">Accounts</div>` +
    `<div class="side-nav">${accountsHtml}</div>` +
    `<div class="side-foot">` +
    `<div class="side-meter-head"><span>Close readiness</span><span class="pct mono" data-roll-key="close-pct">${pct}%</span></div>` +
    `<div class="side-meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>` +
    `<div class="side-keys" aria-hidden="true"><span><kbd>J</kbd><kbd>K</kbd> step</span><span><kbd>A</kbd> approve</span></div>` +
    `</div></nav>`
  );
}

function renderMobileBar(state: AppState): string {
  const remainingAll = CASES.length - state.resolved.length;
  const tabs = NAV_ITEMS.map(([id, , label]) => {
    const active = state.view === id;
    const badge = id === "review" ? ` (${remainingAll})` : "";
    return `<button class="m-tab${active ? " on" : ""}" type="button" data-view="${id}" aria-pressed="${active}">${label}${badge}</button>`;
  }).join("");
  return `<div class="app-tabs" role="tablist" aria-label="Workspace views">${tabs}</div>`;
}

/** The "Needs your decision" list. */
export function renderQueue(open: Case[], selectedId: string | null): string {
  if (open.length === 0) return '<li class="q-empty">Nothing needs your decision.</li>';
  return open
    .map((c) => {
      const tone = c.note.tone === "warn" ? "warn" : "accent";
      return (
        `<li><button class="q-item" type="button" data-case="${c.id}"${c.id === selectedId ? ' aria-current="true"' : ""}>` +
        `<span class="row"><span class="who"><i class="q-dot ${tone}" aria-hidden="true"></i><span class="who-txt">${esc(c.who)}</span></span>` +
        `<span class="q-amt mono">$${c.amount}</span></span>` +
        `<span class="q-sub"><span class="why">${esc(c.why)}</span><span class="q-date mono">${esc(c.date)}</span></span></button></li>`
      );
    })
    .join("");
}

/** The "Matched today" list — clickable so the user can inspect posted items and undo approvals. */
export function renderDone(items: Case[], selectedId: string | null, resolvedIds: string[]): string {
  if (items.length === 0) return '<li class="q-empty">No matched items in this account.</li>';
  return items
    .map((c) => {
      const fresh = resolvedIds.includes(c.id);
      return (
        `<li><button class="q-done${fresh ? " fresh" : ""}" type="button" data-case="${c.id}"${c.id === selectedId ? ' aria-current="true"' : ""}>` +
        `<span class="who"><i class="q-dot ok" aria-hidden="true"></i><span class="who-txt">${esc(c.who)}</span></span>` +
        `<span class="q-done-amt mono">$${c.amount}</span></button></li>`
      );
    })
    .join("");
}

function renderDocPreview(key: string, doc: EvidenceDoc): string {
  const rows = doc.rows
    .map(([k, v]) => `<div class="doc-row"><span>${esc(k)}</span><span class="mono">${esc(v)}</span></div>`)
    .join("");
  const excerpt = doc.excerpt ? `<blockquote class="doc-excerpt">${esc(doc.excerpt)}</blockquote>` : "";
  return (
    `<section class="doc-preview" aria-label="Evidence document">` +
    `<div class="doc-head"><div class="doc-title-wrap"><span class="doc-ic">${icon("file", 14)}</span>` +
    `<div><b>${esc(doc.title)}</b><span>${esc(doc.source)} · ${esc(doc.meta)}</span></div></div>` +
    `<div class="doc-head-r"><span class="verified-chip">${icon("shield", 12)}Verified</span>` +
    `<button class="doc-close" type="button" data-close-doc aria-label="Close document preview">${icon("close", 14)}</button></div></div>` +
    `<div class="doc-rows">${rows}</div>${excerpt}` +
    `<span class="sr-only">Showing ${esc(key)}</span></section>`
  );
}

function renderReviewDetail(state: AppState): string {
  const open = openExceptions(state);
  const matched = matchedCases(state);
  const c = findCase(state.selectedId) ?? open[0] ?? null;

  if (!c) {
    const filterNote =
      state.accountFilter !== "all"
        ? `No open exceptions remain in ${ACCOUNTS.find((a) => a.id === state.accountFilter)?.label ?? "this account"}.`
        : "Every exception has a decision. Unfino keeps matching as new transactions arrive.";
    const actionBtn =
      state.accountFilter !== "all"
        ? '<button class="btn btn-quiet" type="button" data-view="review">Show all accounts</button>'
        : '<button class="btn btn-quiet" type="button" data-reset>Replay the demo</button>';
    return (
      `<div class="app-clear"><div class="clear-mark">${icon("check", 18)}</div>` +
      `<h2 class="d-title">The queue is clear</h2><p>${filterNote}</p>${actionBtn}</div>`
    );
  }

  const isUserResolved = state.resolved.includes(c.id);
  const isSettled = Boolean(c.autoMatched || isUserResolved);
  const listForNav = isSettled ? matched : open;
  const navIndex = Math.max(
    listForNav.findIndex((item) => item.id === c.id),
    0,
  );
  const navTotal = Math.max(listForNav.length, 1);

  const totalW = c.parts.reduce((acc, p) => acc + p.w, 0) || 1;
  const rawShares = c.parts.map((p) => (p.w / totalW) * 100);
  const shares = rawShares.map((v) => Math.floor(v));
  let rem = 100 - shares.reduce((a, b) => a + b, 0);
  const order = rawShares
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < rem && k < order.length; k++) {
    shares[order[k]!.i] += 1;
  }

  const parts = c.parts
    .map((p, idx) => {
      const sel = state.selectedPart === idx;
      const share = shares[idx] ?? 0;
      const shareLabel = p.kind === "missing" ? "Missing" : p.kind === "diff" ? "Variance" : `${share}%`;
      const docAttr = p.docKey ? ` data-part-doc="${esc(p.docKey)}"` : "";
      return (
        `<button type="button" class="flow-part${p.kind ? ` ${p.kind}` : ""}${sel ? " sel" : ""}" style="flex: ${p.w} 1 0" data-part="${idx}"${docAttr} aria-pressed="${sel}">` +
        `<span class="fp-top"><span class="lab mono">${esc(p.label)}</span><span class="fp-share mono">${shareLabel}</span></span>` +
        `<span class="amt mono">${esc(p.amt)}</span>` +
        `<span class="fp-bar" aria-hidden="true"><i style="width:${Math.max(share, 12)}%"></i></span></button>`
      );
    })
    .join("");

  const activePart = state.selectedPart !== null ? c.parts[state.selectedPart] : undefined;
  const partInspect = activePart
    ? `<div class="flow-inspect"><div class="fi-main"><b class="mono">${esc(activePart.label)}</b><span>${esc(activePart.detail)}</span></div>` +
      `<div class="fi-meta"><span>${esc(activePart.meta)}</span>` +
      (activePart.docKey
        ? `<button type="button" class="fi-link" data-doc="${esc(activePart.docKey)}">Inspect source ${icon("arrowRight", 13)}</button>`
        : "") +
      `</div></div>`
    : "";

  const entryRows = c.entry.length
    ? `<div class="je-list">` +
      c.entry
        .map(
          (line) =>
            `<div class="line"><span class="je-acct"><span class="je-code mono">${esc(line.code)}</span>` +
            `<span class="je-side mono ${line.side.toLowerCase()}">${line.side}</span><span class="je-name">${esc(line.account)}</span></span>` +
            `<span class="je-amt mono">${esc(line.amount)}</span></div>`,
        )
        .join("") +
      (c.entryTotal
        ? `<div class="line je-total"><span class="je-bal"><i class="q-dot ok" aria-hidden="true"></i><span class="mono">${c.entryId ? esc(c.entryId) : "Total"}</span> · Balanced</span><span class="mono">$${esc(c.entryTotal)}</span></div>`
        : "") +
      `</div>`
    : `<div class="dim">${esc(c.noEntry ?? "")}</div>`;

  const evidence = c.evidence
    .map((e) => `<div class="ev-line">${withInteractiveRefs(e, state.openDoc)}</div>`)
    .join("");

  const docEntries = Object.entries(c.docs);
  const sourceChips = docEntries.length
    ? `<div class="ev-docs">${docEntries
        .map(([k, d]) => {
          const active = state.openDoc === k;
          return (
            `<button type="button" class="ev-doc-btn${active ? " on" : ""}" data-doc="${esc(k)}" aria-pressed="${active}">` +
            `${icon("file", 13)}<span class="ev-doc-t">${esc(d.title)}</span><span class="ev-doc-s">${esc(d.source.split("·")[0]?.trim() ?? d.source)}</span></button>`
          );
        })
        .join("")}</div>`
    : "";

  const docObj = state.openDoc ? c.docs[state.openDoc] : undefined;
  const docPreview = state.openDoc && docObj ? renderDocPreview(state.openDoc, docObj) : "";

  const extraNotes = state.notes[c.id] ?? [];
  const baseSteps = c.activity.map((step, i) => {
    const isLastOpen = !isSettled && i === c.activity.length - 1;
    if (isUserResolved && i === c.activity.length - 1) {
      return `<li><span class="mk ok">${icon("check", 11)}</span><span class="act-txt">Approved by you${c.entryId ? ` · Posted <span class="nw mono">${esc(c.entryId)}</span>` : " · Payment held"}</span><span class="act-t mono">Just now</span></li>`;
    }
    return isLastOpen
      ? `<li class="wait"><span class="mk pulse"><i aria-hidden="true"></i></span><span class="act-txt">${ids(esc(step.text))}</span><span class="act-t mono">${esc(step.time)}</span></li>`
      : `<li><span class="mk ok">${icon("check", 11)}</span><span class="act-txt">${ids(esc(step.text))}</span><span class="act-t mono">${esc(step.time)}</span></li>`;
  });

  const isFreshReply = state.motionCue?.kind === "reply" && state.motionCue.targetId === c.id;
  const noteSteps = extraNotes.map((n, idx) => {
    const freshCls = isFreshReply && idx === extraNotes.length - 1 ? " seat-in" : "";
    return n.from === "you"
      ? `<li class="from-you${freshCls}"><span class="mk you" aria-hidden="true">Y</span><span class="act-txt">${ids(esc(n.text))}</span><span class="act-t mono">${esc(n.time)}</span></li>`
      : `<li class="from-ai${freshCls}"><span class="mk ai">${mark(11)}</span><span class="act-txt">${ids(esc(n.text))}</span><span class="act-t mono">${esc(n.time)}</span></li>`;
  });

  const isThinkingHere = state.thinking?.caseId === c.id;
  const thinkTray =
    isThinkingHere && state.thinking
      ? `<div class="think-tray" role="status" aria-live="polite">` +
        `<span class="think-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>` +
        `<span class="think-copy"><b>${esc(state.thinking.lead)}</b><span>${esc(state.thinking.detail)}</span></span>` +
        `<span class="think-time mono">${esc(state.thinking.elapsed)}</span></div>`
      : "";

  const askedSet = new Set(extraNotes.filter((n) => n.from === "you").map((n) => n.text));
  const remainingQuestions = c.quickQuestions.filter((qq) => !askedSet.has(qq.q));
  const quickBtns =
    remainingQuestions.length && !isThinkingHere
      ? `<div class="ask-prompts">${remainingQuestions
          .map((qq, idx) => `<button type="button" class="ask-prompt" data-ask="${idx}">${icon("spark", 11)}<span>${esc(qq.q)}</span></button>`)
          .join("")}</div>`
      : "";

  const actionControls = isSettled
    ? isUserResolved
      ? `<div class="d-actions"><span class="d-state ok">${icon("check", 14)} ${c.entryId ? `Posted <span class="mono">${esc(c.entryId)}</span>` : "Held"}</span>` +
        `<button class="btn btn-quiet btn-sm" type="button" data-undo="${c.id}">${icon("undo", 14)} Undo</button></div>`
      : `<div class="d-actions"><span class="d-state ok">${icon("check", 14)} Auto-posted ${c.entryId ? `<span class="mono">${esc(c.entryId)}</span>` : ""}</span></div>`
    : `<div class="d-actions"><button class="btn btn-accent" type="button" data-approve>${esc(c.action)}<kbd aria-hidden="true">A</kbd></button></div>`;

  const bar =
    `<div class="d-bar"><div class="crumbs"><span>${isSettled ? "Matched" : "Review"}</span>${icon("chevron", 13)}` +
    `<span class="cur mono">${esc(c.ref)}</span><span class="crumb-sep" aria-hidden="true">/</span>` +
    `<span class="crumb-acct mono">${esc(c.accountLabel)}</span></div>` +
    `<div class="d-nav"><span class="count mono">${navIndex + 1} / ${navTotal}</span>` +
    `<span class="nav-step">` +
    `<button type="button" data-nav="prev" aria-label="Previous item (K)" title="Previous (K)">${icon("up", 13)}</button>` +
    `<button type="button" data-nav="next" aria-label="Next item (J)" title="Next (J)">${icon("down", 13)}</button>` +
    `</span></div></div>`;

  const approveCue = state.motionCue?.kind === "approve";
  const toastHtml = state.toast
    ? `<div class="app-toast${approveCue ? " is-fresh" : ""}" role="status">` +
      `<span class="detent-sweep" aria-hidden="true"></span>` +
      `<span class="toast-msg"><span class="drawn-check">${icon("check", 14)}</span>${esc(state.toast.text)}</span>` +
      (state.toast.undoId
        ? `<button type="button" class="toast-undo" data-undo="${state.toast.undoId}">${icon("undo", 13)} Undo</button>`
        : "") +
      `</div>`
    : "";

  const totalSteps = c.activity.length + extraNotes.length;
  const docCount = docEntries.length;
  const agent =
    `<section class="agent" aria-label="Unfino activity">` +
    `<div class="agent-head"><div class="agent-id">${mark(13)}<b>Unfino</b><span>Activity</span></div>` +
    `<span class="agent-hint mono">${isThinkingHere ? "Analyzing…" : isSettled ? "Synced to ledger" : `${totalSteps} steps`}</span></div>` +
    `<ol class="timeline">${baseSteps.join("")}${noteSteps.join("")}</ol>` +
    quickBtns +
    thinkTray +
    `<form class="ask-form${isThinkingHere ? " is-busy" : ""}" data-ask-form>` +
    `<input type="text" name="q" autocomplete="off" placeholder="Ask Unfino about ${esc(c.ref)}…" aria-label="Ask Unfino about this item"${isThinkingHere ? " disabled" : ""} />` +
    `<button type="submit" aria-label="Send question"${isThinkingHere ? " disabled" : ""}>${icon("send", 14)}</button></form></section>`;

  const flowTone = c.note.tone === "ok" ? "ok" : "warn";
  const stepClass =
    state.motionCue?.kind === "step-next"
      ? " cue-next"
      : state.motionCue?.kind === "step-prev"
        ? " cue-prev"
        : "";

  return (
    bar +
    toastHtml +
    `<div class="d-head${stepClass}"><div><h2 class="d-title">${esc(c.why)}</h2>` +
    `<p class="d-sum">${ids(esc(c.summary))}</p></div>${actionControls}</div>` +
    `<section class="flow-card${stepClass}" aria-label="Transaction allocation">` +
    `<div class="flow-card-head"><span>Reconciliation breakdown</span><span class="flow-pill ${flowTone}"><i class="q-dot ${flowTone}" aria-hidden="true"></i>${esc(c.note.status)}</span></div>` +
    `<div class="flow"><div class="flow-top"><div class="ft-left"><span class="ft-label">${esc(c.top.label)}</span><span class="ft-sub mono">${esc(c.who)} · ${esc(c.accountLabel)}</span></div><span class="amt mono">${esc(c.top.amt)}</span></div>` +
    `<div class="flow-rail" aria-hidden="true"></div>` +
    `<div class="flow-parts">${parts}</div>${partInspect}</div>` +
    `<p class="flow-note"><span>${esc(c.note.text)}</span><span class="flow-tip">Hover to trace sources · click to inspect</span></p>` +
    `</section>` +
    `<div class="d-grid">` +
    `<section class="panel-card"><div class="d-col-h"><h3>${isSettled ? "Posted entry" : "Proposed entry"}</h3>${c.entryId ? `<span class="col-id mono">${esc(c.entryId)}</span>` : ""}</div>${entryRows}</section>` +
    `<section class="panel-card"><div class="d-col-h"><h3>Evidence</h3><span class="col-id mono">${docCount} ${docCount === 1 ? "source" : "sources"}</span></div><div class="ev-list">${evidence}</div>${sourceChips}</section>` +
    `</div>` +
    docPreview +
    agent
  );
}

function renderReviewView(state: AppState): string {
  const open = openExceptions(state);
  const matched = matchedCases(state);
  const activeId = state.selectedId ?? open[0]?.id ?? null;
  const openExposure = open.reduce((sum, item) => sum + parseAmt(item.amount), 0);
  const acctLabel =
    state.accountFilter === "all"
      ? null
      : ACCOUNTS.find((a) => a.id === state.accountFilter)?.label ?? state.accountFilter;

  const filterRow = acctLabel
    ? `<div class="q-filter"><span>Account: <b>${esc(acctLabel)}</b></span><button type="button" data-account="all">Clear</button></div>`
    : "";

  return (
    `<div class="app-queue">${filterRow}` +
    `<div class="q-head"><h3>Needs your decision</h3><span class="q-head-r">${open.length > 0 ? `<span class="q-vol mono" data-roll-key="open-exposure">${fmtUsd(openExposure)}</span>` : ""}<span class="q-cnt mono" data-roll-key="queue-open-cnt">${open.length}</span></span></div>` +
    `<ul class="q-ul" id="queue">${renderQueue(open, activeId)}</ul>` +
    `<div class="q-head done-title"><h3>Matched today</h3><span class="q-cnt mono" data-roll-key="queue-done-cnt">${matched.length}</span></div>` +
    `<ul class="done-list" id="done">${renderDone(matched, activeId, state.resolved)}</ul></div>` +
    `<div class="app-detail" id="detail">${renderReviewDetail(state)}</div>`
  );
}

function renderReconciliationsView(state: AppState): string {
  const open = openExceptions(state);
  const matched = matchedCases(state);
  const all = [
    ...open.map((c) => ({ c, status: "open" as const })),
    ...matched.map((c) => ({ c, status: "matched" as const })),
  ];
  const filtered = all.filter((item) => state.reconFilter === "all" || item.status === state.reconFilter);
  const matchedPct = all.length ? Math.round((matched.length / all.length) * 100) : 100;
  const matchedVol = matched.reduce((s, c) => s + parseAmt(c.amount), 0);
  const openVol = open.reduce((s, c) => s + parseAmt(c.amount), 0);

  const filters: [ReconFilter, string, number][] = [
    ["all", "All", all.length],
    ["open", "Needs decision", open.length],
    ["matched", "Matched", matched.length],
  ];

  const filterBtns = filters
    .map(
      ([id, label, count]) =>
        `<button type="button" class="v-seg${state.reconFilter === id ? " on" : ""}" data-recon-filter="${id}">${label}<span class="mono">${count}</span></button>`,
    )
    .join("");

  const rows = filtered
    .map(({ c, status }) => {
      const label = status === "open" ? c.note.status : state.resolved.includes(c.id) ? "Approved" : "Auto-matched";
      const dotClass = status === "open" ? (c.note.tone === "warn" ? "warn" : "accent") : "ok";
      return (
        `<li><button type="button" class="v-row" data-jump-case="${c.id}">` +
        `<span class="vr-main"><i class="q-dot ${dotClass}" aria-hidden="true"></i><span class="vr-who"><b>${esc(c.who)}</b><span>${esc(c.why)}</span></span></span>` +
        `<span class="vr-acct mono">${esc(c.accountLabel)}</span>` +
        `<span class="vr-date mono">${esc(c.date)}</span>` +
        `<span class="vr-stat"><span class="stat-pill ${dotClass}"><i class="q-dot ${dotClass}" aria-hidden="true"></i>${esc(label)}</span></span>` +
        `<span class="vr-amt mono">$${esc(c.amount)}</span>` +
        `<span class="vr-go" aria-hidden="true">${icon("chevron", 13)}</span></button></li>`
      );
    })
    .join("");

  return (
    `<div class="app-view">` +
    `<div class="d-bar"><div class="crumbs"><span>Workspace</span>${icon("chevron", 13)}<span class="cur">Reconciliations</span></div>` +
    `<div class="v-segs">${filterBtns}</div></div>` +
    `<div class="v-body">` +
    `<div class="v-summary">` +
    `<div class="vs-stat"><span>Reconciled rate</span><b class="mono" data-roll-key="recon-pct">${matchedPct}%</b><div class="side-meter"><i style="width:${matchedPct}%"></i></div></div>` +
    `<div class="vs-stat"><span>Cleared volume</span><b class="mono" data-roll-key="recon-cleared">${fmtUsd(matchedVol)}</b><span class="vs-sub">${matched.length} of ${all.length} transactions · $0.00 variance</span></div>` +
    `<div class="vs-stat"><span>Awaiting sign-off</span><b class="mono" data-roll-key="recon-open">${fmtUsd(openVol)}</b><span class="vs-sub">${open.length} open items · select any row to review</span></div>` +
    `</div>` +
    `<div class="v-table">` +
    `<div class="v-thead" aria-hidden="true"><span>Counterparty</span><span>Account</span><span>Date</span><span>Status</span><span class="ta-r">Amount</span><span></span></div>` +
    `<ul class="v-list">${rows || '<li class="q-empty">No transactions match this filter.</li>'}</ul></div>` +
    `</div></div>`
  );
}

function renderJournalView(state: AppState): string {
  const entries = allCases().filter(
    (c) => c.entry.length > 0 && (state.accountFilter === "all" || c.account === state.accountFilter),
  );
  const postedCount = entries.filter((c) => c.autoMatched || state.resolved.includes(c.id)).length;
  const draftCount = entries.length - postedCount;
  const active = entries.find((c) => c.entryId === state.selectedJournalId) ?? entries[0];

  const list = entries
    .map((c) => {
      const posted = Boolean(c.autoMatched || state.resolved.includes(c.id));
      const on = active?.entryId === c.entryId;
      return (
        `<li><button type="button" class="q-item" data-journal="${esc(c.entryId ?? c.id)}"${on ? ' aria-current="true"' : ""}>` +
        `<span class="row"><span class="who"><i class="q-dot ${posted ? "ok" : "accent"}" aria-hidden="true"></i><span class="who-txt mono">${esc(c.entryId ?? c.ref)}</span></span>` +
        `<span class="q-amt mono">$${esc(c.entryTotal ?? c.amount)}</span></span>` +
        `<span class="q-sub"><span class="why">${esc(c.who)}</span><span class="q-date">${posted ? "Posted" : "Draft"}</span></span></button></li>`
      );
    })
    .join("");

  const detail = active
    ? (() => {
        const posted = Boolean(active.autoMatched || state.resolved.includes(active.id));
        const lines = active.entry
          .map(
            (l) =>
              `<div class="je-trow"><span class="je-code mono">${esc(l.code)}</span>` +
              `<span class="je-tname">${esc(l.account)}</span>` +
              `<span class="je-num mono${l.side === "DR" ? " on" : ""}">${l.side === "DR" ? `$${esc(l.amount)}` : "—"}</span>` +
              `<span class="je-num mono${l.side === "CR" ? " on" : ""}">${l.side === "CR" ? `$${esc(l.amount)}` : "—"}</span></div>`,
          )
          .join("");

        const backingDocs = Object.entries(active.docs)
          .map(
            ([label, doc]) =>
              `<button type="button" class="ev-doc-btn" data-jump-ev="${esc(`${active.id}::${label}`)}">` +
              `${icon("file", 13)}<span class="ev-doc-t">${esc(doc.title)}</span><span class="ev-doc-s">${esc(doc.source.split("·")[0]?.trim() ?? doc.source)}</span></button>`,
          )
          .join("");

        return (
          `<div class="d-bar"><div class="crumbs"><span>Journal entries</span>${icon("chevron", 13)}<span class="cur mono">${esc(active.entryId ?? active.ref)}</span></div>` +
          `<button type="button" class="fi-link" data-jump-case="${active.id}">Open in Review ${icon("arrowRight", 13)}</button></div>` +
          `<div class="d-head"><div><h2 class="d-title">${esc(active.who)} — ${esc(active.why)}</h2>` +
          `<p class="d-sum">${esc(active.date)} · <span class="mono">${esc(active.accountLabel)}</span> · ${posted ? "Posted to general ledger" : "Draft awaiting approval"}</p></div>` +
          (posted
            ? `<span class="d-state ok">${icon("check", 14)} Posted</span>`
            : `<button class="btn btn-accent" type="button" data-approve-id="${active.id}">${esc(active.action)}</button>`) +
          `</div>` +
          `<section class="je-card"><div class="d-col-h"><h3>Double-entry ledger</h3><span class="col-id mono">${esc(active.ref)}</span></div>` +
          `<div class="je-table">` +
          `<div class="je-thead"><span>Code</span><span>Account</span><span class="ta-r">Debit</span><span class="ta-r">Credit</span></div>` +
          `${lines}` +
          `<div class="je-trow je-tfoot"><span></span><span class="je-bal"><i class="q-dot ok" aria-hidden="true"></i>Balanced total</span>` +
          `<span class="je-num mono on">$${esc(active.entryTotal ?? active.amount)}</span>` +
          `<span class="je-num mono on">$${esc(active.entryTotal ?? active.amount)}</span></div>` +
          `</div></section>` +
          `<section class="panel-card"><div class="d-col-h"><h3>Audit context &amp; backing sources</h3><span class="col-id mono">${Object.keys(active.docs).length} verified</span></div>` +
          `<p class="dim">${ids(esc(active.summary))}</p>` +
          `<div class="ev-docs">${backingDocs}</div></section>`
        );
      })()
    : '<div class="app-clear"><p>No journal entries in this account.</p></div>';

  return (
    `<div class="app-queue">` +
    `<div class="q-head"><h3>General ledger</h3><span class="q-cnt mono">${postedCount} posted · ${draftCount} draft</span></div>` +
    `<ul class="q-ul">${list}</ul></div>` +
    `<div class="app-detail app-detail-compact">${detail}</div>`
  );
}

function renderEvidenceView(state: AppState): string {
  const docs: { key: string; caseItem: Case; label: string; doc: EvidenceDoc }[] = [];
  for (const c of allCases()) {
    if (state.accountFilter !== "all" && c.account !== state.accountFilter) continue;
    for (const [label, doc] of Object.entries(c.docs)) {
      docs.push({ key: `${c.id}::${label}`, caseItem: c, label, doc });
    }
  }
  const active = docs.find((d) => d.key === state.selectedEvidenceKey) ?? docs[0];

  const list = docs
    .map((d) => {
      const on = active?.key === d.key;
      return (
        `<li><button type="button" class="q-item ev-item" data-ev-item="${esc(d.key)}"${on ? ' aria-current="true"' : ""}>` +
        `<span class="row"><span class="who"><span class="ev-mini-ic">${icon("file", 13)}</span><span class="who-txt">${esc(d.doc.title)}</span></span>` +
        `<span class="q-date mono">${esc(d.caseItem.date)}</span></span>` +
        `<span class="q-sub"><span class="why">${esc(d.doc.source)}</span><span class="q-date mono">${esc(d.caseItem.ref)}</span></span></button></li>`
      );
    })
    .join("");

  const detail = active
    ? (() => {
        const settled = Boolean(active.caseItem.autoMatched || state.resolved.includes(active.caseItem.id));
        const dotClass = settled ? "ok" : active.caseItem.note.tone === "warn" ? "warn" : "accent";
        const statText = settled ? "Matched" : active.caseItem.note.status;
        return (
          `<div class="d-bar"><div class="crumbs"><span>Evidence</span>${icon("chevron", 13)}<span class="cur mono">${esc(active.caseItem.ref)}</span></div>` +
          `<button type="button" class="fi-link" data-jump-case="${active.caseItem.id}">Open linked case ${icon("arrowRight", 13)}</button></div>` +
          `<div class="d-head"><div><h2 class="d-title">${esc(active.doc.title)}</h2>` +
          `<p class="d-sum">${esc(active.doc.source)} · ${esc(active.doc.meta)}</p></div>` +
          `<span class="verified-chip">${icon("shield", 13)}Verified extract</span></div>` +
          `<div class="doc-preview doc-preview-full"><div class="doc-rows">` +
          active.doc.rows.map(([k, v]) => `<div class="doc-row"><span>${esc(k)}</span><span class="mono">${esc(v)}</span></div>`).join("") +
          `</div>${active.doc.excerpt ? `<blockquote class="doc-excerpt">${esc(active.doc.excerpt)}</blockquote>` : ""}</div>` +
          `<button type="button" class="ev-linked-card" data-jump-case="${active.caseItem.id}">` +
          `<div class="ev-lc-top"><span class="ev-lc-k">Linked transaction</span><span class="stat-pill ${dotClass}"><i class="q-dot ${dotClass}" aria-hidden="true"></i>${esc(statText)}</span></div>` +
          `<div class="ev-lc-main"><b>${esc(active.caseItem.who)}</b><span class="mono">$${esc(active.caseItem.amount)}</span></div>` +
          `<p class="dim">${ids(esc(active.caseItem.summary))}</p></button>`
        );
      })()
    : '<div class="app-clear"><p>No evidence documents in this account.</p></div>';

  return (
    `<div class="app-queue">` +
    `<div class="q-head"><h3>Source vault</h3><span class="q-cnt mono">${docs.length} files</span></div>` +
    `<ul class="q-ul ev-scroll">${list}</ul></div>` +
    `<div class="app-detail app-detail-compact">${detail}</div>`
  );
}

function renderChecklistView(state: AppState): string {
  const { pct, resolvedCount, totalCount } = closeProgress(state);
  const remaining = totalCount - resolvedCount;

  const items = CLOSE_TASKS.map((t) => {
    const done = t.linkedToQueue ? remaining === 0 : Boolean(state.checkedTasks[t.id]);
    const detail = t.linkedToQueue
      ? remaining === 0
        ? `All ${totalCount} review exceptions resolved.`
        : `${resolvedCount} of ${totalCount} exceptions resolved (${remaining} waiting in Review).`
      : t.detail;

    const ownerBadge =
      t.owner === "Unfino"
        ? `<span class="ck-owner ai">${mark(10)}<span>Unfino</span></span>`
        : `<span class="ck-owner">${esc(t.owner)}</span>`;

    const tag = t.linkedToQueue ? `<span class="ck-tag live">Live</span>` : t.owner === "Unfino" ? `<span class="ck-tag">Auto</span>` : "";

    const justChecked = done && state.motionCue?.kind === "check" && state.motionCue.targetId === t.id;
    const checkBox = `<span class="ck-box${justChecked ? " drawn-check" : ""}" aria-hidden="true">${done ? icon("check", 12) : ""}</span>`;

    const control = t.linkedToQueue
      ? `<button type="button" class="ck-row${done ? " done" : ""}" data-view="review">` +
        `${checkBox}` +
        `<span class="ck-txt"><span class="ck-title-line"><b>${esc(t.title)}</b>${tag}</span><span>${esc(detail)}</span></span>` +
        `${ownerBadge}</button>`
      : `<button type="button" class="ck-row${done ? " done" : ""}${justChecked ? " just-checked" : ""}" data-task="${t.id}" aria-pressed="${done}">` +
        `${checkBox}` +
        `<span class="ck-txt"><span class="ck-title-line"><b>${esc(t.title)}</b>${tag}</span><span>${esc(detail)}</span></span>` +
        `${ownerBadge}</button>`;

    return `<li>${control}</li>`;
  }).join("");

  return (
    `<div class="app-view">` +
    `<div class="d-bar"><div class="crumbs"><span>Close checklist</span>${icon("chevron", 13)}<span class="cur">November 2026</span></div>` +
    `<span class="count mono"><span data-roll-key="ck-ready">${pct}%</span> ready</span></div>` +
    `<div class="v-body">` +
    `<div class="ck-head"><div><h2 class="d-title">November close</h2>` +
    `<p class="d-sum">Tasks update live as you approve entries in Review. Click any manual sign-off item to toggle.</p></div>` +
    `<div class="ck-pct"><div class="ck-pct-top"><b class="mono" data-roll-key="ck-pct">${pct}%</b><span>${remaining} open in Review</span></div><div class="side-meter"><i style="width:${pct}%"></i></div></div></div>` +
    `<ul class="ck-list">${items}</ul></div></div>`
  );
}

/** Full product screen inner HTML. */
export function renderApp(state: AppState): string {
  let main: string;
  switch (state.view) {
    case "reconciliations":
      main = renderReconciliationsView(state);
      break;
    case "journal":
      main = renderJournalView(state);
      break;
    case "evidence":
      main = renderEvidenceView(state);
      break;
    case "checklist":
      main = renderChecklistView(state);
      break;
    default:
      main = renderReviewView(state);
  }
  return renderSidebar(state) + `<div class="app-main">${renderMobileBar(state)}<div class="app-body">${main}</div></div>`;
}
