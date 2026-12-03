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
  };
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

/** Keep document IDs such as "INV-1051" on one line. */
const ids = (s: string): string => s.replace(/\b([A-Z]{2,4}-\d{3,4})\b/g, '<span class="nw">$1</span>');

const withInteractiveRefs = (s: string, openDoc: string | null): string =>
  ids(
    esc(s).replace(/\{([^}]+)\}/g, (_m, key: string) => {
      const active = openDoc === key ? ' aria-pressed="true"' : ' aria-pressed="false"';
      return `<button class="ref-btn" type="button" data-doc="${key}"${active}>${key}</button>`;
    }),
  );

export function allCases(): Case[] {
  return [...CASES, ...BASE_DONE];
}

export function findCase(id: string | null): Case | undefined {
  if (!id) return undefined;
  return allCases().find((c) => c.id === id);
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
    const count = id === "review" ? `<span class="s-count" id="review-count">${remainingAll}</span>` : "";
    return (
      `<button class="item${active ? " on" : ""}" type="button" data-view="${id}"${active ? ' aria-current="page"' : ""}>` +
      `<span class="l">${icon(ic)}<span>${label}</span></span>${count}</button>`
    );
  }).join("");

  const accountsHtml = ACCOUNTS.map((a) => {
    const active = state.accountFilter === a.id;
    return (
      `<button class="item${active ? " on" : ""}" type="button" data-account="${a.id}" aria-pressed="${active}">` +
      `<span class="l">${icon(a.icon)}<span>${a.label}</span></span><span class="s-sub">${a.suffix}</span></button>`
    );
  }).join("");

  return (
    `<nav class="app-side" aria-label="Unfino workspace">` +
    `<div class="org"><span class="org-mark" aria-hidden="true">N</span><div><b>Northlane Inc.</b><span>Nov 2026 close</span></div></div>` +
    `<div class="side-nav">${navHtml}</div>` +
    `<div class="group">Accounts</div>` +
    `<div class="side-nav">${accountsHtml}</div>` +
    `<div class="side-foot">` +
    `<div class="side-meter-head"><span>Close readiness</span><span class="pct">${pct}%</span></div>` +
    `<div class="side-meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>` +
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
        `<span class="row"><span class="who"><i class="q-dot ${tone}" aria-hidden="true"></i>${esc(c.who)}</span><span class="q-amt">${c.amount}</span></span>` +
        `<span class="why">${esc(c.why)}</span></button></li>`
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
        `<span class="who"><i class="q-dot ok" aria-hidden="true"></i>${esc(c.who)}</span><span>${c.amount}</span></button></li>`
      );
    })
    .join("");
}

function renderDocPreview(key: string, doc: EvidenceDoc): string {
  const rows = doc.rows
    .map(([k, v]) => `<div class="doc-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>`)
    .join("");
  const excerpt = doc.excerpt ? `<p class="doc-excerpt">${esc(doc.excerpt)}</p>` : "";
  return (
    `<section class="doc-preview" aria-label="Evidence document">` +
    `<div class="doc-head"><div class="doc-title-wrap">${icon("file", 15)}<div><b>${esc(doc.title)}</b><span>${esc(doc.source)} · ${esc(doc.meta)}</span></div></div>` +
    `<button class="doc-close" type="button" data-close-doc aria-label="Close document preview">${icon("close", 14)}</button></div>` +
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

  const parts = c.parts
    .map((p, idx) => {
      const sel = state.selectedPart === idx;
      return (
        `<button type="button" class="flow-part${p.kind ? ` ${p.kind}` : ""}${sel ? " sel" : ""}" style="flex: ${p.w} 1 0" data-part="${idx}" aria-pressed="${sel}">` +
        `<span class="lab">${esc(p.label)}</span><span class="amt">${esc(p.amt)}</span></button>`
      );
    })
    .join("");

  const activePart = state.selectedPart !== null ? c.parts[state.selectedPart] : undefined;
  const partInspect = activePart
    ? `<div class="flow-inspect"><div class="fi-main"><b>${esc(activePart.label)}</b><span>${esc(activePart.detail)}</span></div>` +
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
            `<div class="line"><span class="je-acct"><span class="je-code">${esc(line.code)}</span>` +
            `<span class="je-side ${line.side.toLowerCase()}">${line.side}</span><span>${esc(line.account)}</span></span>` +
            `<span class="je-amt">${esc(line.amount)}</span></div>`,
        )
        .join("") +
      (c.entryTotal
        ? `<div class="line je-total"><span>${c.entryId ? esc(c.entryId) : "Total"} · Balanced</span><span>${esc(c.entryTotal)}</span></div>`
        : "") +
      `</div>`
    : `<div class="dim">${esc(c.noEntry ?? "")}</div>`;

  const evidence = c.evidence
    .map((e) => `<div class="ev-line">${withInteractiveRefs(e, state.openDoc)}</div>`)
    .join("");

  const docObj = state.openDoc ? c.docs[state.openDoc] : undefined;
  const docPreview = state.openDoc && docObj ? renderDocPreview(state.openDoc, docObj) : "";

  const extraNotes = state.notes[c.id] ?? [];
  const baseSteps = c.activity.map((step, i) => {
    const isLastOpen = !isSettled && i === c.activity.length - 1;
    if (isUserResolved && i === c.activity.length - 1) {
      return `<li><span class="mk">${icon("check", 15)}</span><span class="act-txt">Approved by you${c.entryId ? ` · Posted <span class="nw">${esc(c.entryId)}</span>` : " · Payment held"}</span><span class="act-t">Just now</span></li>`;
    }
    return isLastOpen
      ? `<li class="wait"><span class="mk">${icon("dot", 15)}</span><span class="act-txt">${ids(esc(step.text))}</span><span class="act-t">${esc(step.time)}</span></li>`
      : `<li><span class="mk">${icon("check", 15)}</span><span class="act-txt">${ids(esc(step.text))}</span><span class="act-t">${esc(step.time)}</span></li>`;
  });

  const noteSteps = extraNotes.map((n) =>
    n.from === "you"
      ? `<li class="from-you"><span class="mk-you" aria-hidden="true">You</span><span class="act-txt">${ids(esc(n.text))}</span><span class="act-t">${esc(n.time)}</span></li>`
      : `<li class="from-ai"><span class="mk-ai">${mark(12)}</span><span class="act-txt">${ids(esc(n.text))}</span><span class="act-t">${esc(n.time)}</span></li>`,
  );

  const askedSet = new Set(extraNotes.filter((n) => n.from === "you").map((n) => n.text));
  const remainingQuestions = c.quickQuestions.filter((qq) => !askedSet.has(qq.q));
  const quickBtns = remainingQuestions.length
    ? `<div class="ask-prompts">${remainingQuestions
        .map((qq, idx) => `<button type="button" class="ask-prompt" data-ask="${idx}">${esc(qq.q)}</button>`)
        .join("")}</div>`
    : "";

  const actionControls = isSettled
    ? isUserResolved
      ? `<div class="d-actions"><span class="d-state ok">${icon("check", 14)} ${c.entryId ? `Posted ${esc(c.entryId)}` : "Held"}</span>` +
        `<button class="btn btn-quiet btn-sm" type="button" data-undo="${c.id}">${icon("undo", 14)} Undo</button></div>`
      : `<div class="d-actions"><span class="d-state ok">${icon("check", 14)} Auto-posted ${c.entryId ? esc(c.entryId) : ""}</span></div>`
    : `<div class="d-actions"><button class="btn btn-accent" type="button" data-approve>${esc(c.action)}<kbd aria-hidden="true">A</kbd></button></div>`;

  const bar =
    `<div class="d-bar"><div class="crumbs"><span>${isSettled ? "Matched" : "Review"}</span>${icon("chevron", 14)}` +
    `<span class="cur">${esc(c.ref)}</span><span class="crumb-sep" aria-hidden="true">·</span><span class="crumb-acct">${esc(c.accountLabel)}</span></div>` +
    `<div class="d-nav"><span class="count">${navIndex + 1} / ${navTotal}</span>` +
    `<button type="button" data-nav="prev" aria-label="Previous item (K)" title="Previous (K)">${icon("up", 14)}</button>` +
    `<button type="button" data-nav="next" aria-label="Next item (J)" title="Next (J)">${icon("down", 14)}</button></div></div>`;

  const toastHtml = state.toast
    ? `<div class="app-toast" role="status"><span>${icon("check", 14)} ${esc(state.toast.text)}</span>` +
      (state.toast.undoId
        ? `<button type="button" class="toast-undo" data-undo="${state.toast.undoId}">${icon("undo", 13)} Undo</button>`
        : "") +
      `</div>`
    : "";

  const totalSteps = c.activity.length + extraNotes.length;
  const docCount = Object.keys(c.docs).length;
  const agent =
    `<section class="agent" aria-label="Unfino activity">` +
    `<div class="agent-head"><div class="agent-id">${mark(13)}<b>Unfino</b><span>Activity</span></div>` +
    `<span class="agent-hint">${isSettled ? "Synced to ledger" : `${totalSteps} steps`}</span></div>` +
    `<ol>${baseSteps.join("")}${noteSteps.join("")}</ol>` +
    quickBtns +
    `<form class="ask-form" data-ask-form>` +
    `<input type="text" name="q" autocomplete="off" placeholder="Ask Unfino about ${esc(c.ref)}…" aria-label="Ask Unfino about this item" />` +
    `<button type="submit" aria-label="Send question">${icon("send", 14)}</button></form></section>`;

  return (
    bar +
    toastHtml +
    `<div class="d-head"><div><h2 class="d-title">${esc(c.why)}</h2>` +
    `<p class="d-sum">${ids(esc(c.summary))}</p></div>${actionControls}</div>` +
    `<div class="flow"><div class="flow-top"><span>${esc(c.top.label)}</span><span class="amt">${esc(c.top.amt)}</span></div>` +
    `<div class="flow-parts">${parts}</div>${partInspect}` +
    `<p class="flow-note"><span>${esc(c.note.text)}</span><span class="${c.note.tone}">${esc(c.note.status)}</span></p></div>` +
    `<div class="d-grid">` +
    `<div class="d-col"><div class="d-col-h"><h3>${isSettled ? "Posted entry" : "Proposed entry"}</h3>${c.entryId ? `<span class="col-id">${esc(c.entryId)}</span>` : ""}</div>${entryRows}</div>` +
    `<div class="d-col"><div class="d-col-h"><h3>Evidence</h3><span class="col-id">${docCount} ${docCount === 1 ? "source" : "sources"}</span></div><div class="ev-list">${evidence}</div></div>` +
    `</div>` +
    docPreview +
    agent
  );
}

function renderReviewView(state: AppState): string {
  const open = openExceptions(state);
  const matched = matchedCases(state);
  const activeId = state.selectedId ?? open[0]?.id ?? null;
  const acctLabel =
    state.accountFilter === "all"
      ? null
      : ACCOUNTS.find((a) => a.id === state.accountFilter)?.label ?? state.accountFilter;

  const filterRow = acctLabel
    ? `<div class="q-filter"><span>Account: <b>${esc(acctLabel)}</b></span><button type="button" data-account="all">Clear</button></div>`
    : "";

  return (
    `<div class="app-queue">${filterRow}` +
    `<div class="q-head"><h3>Needs your decision</h3><span class="q-cnt">${open.length}</span></div>` +
    `<ul id="queue">${renderQueue(open, activeId)}</ul>` +
    `<div class="q-head done-title"><h3>Matched today</h3><span class="q-cnt">${matched.length}</span></div>` +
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

  const filters: [ReconFilter, string, number][] = [
    ["all", "All", all.length],
    ["open", "Needs decision", open.length],
    ["matched", "Matched", matched.length],
  ];

  const filterBtns = filters
    .map(
      ([id, label, count]) =>
        `<button type="button" class="v-seg${state.reconFilter === id ? " on" : ""}" data-recon-filter="${id}">${label}<span>${count}</span></button>`,
    )
    .join("");

  const rows = filtered
    .map(({ c, status }) => {
      const label = status === "open" ? c.note.status : state.resolved.includes(c.id) ? "Approved" : "Auto-matched";
      const dotClass = status === "open" ? (c.note.tone === "warn" ? "warn" : "accent") : "ok";
      return (
        `<li><button type="button" class="v-row" data-jump-case="${c.id}">` +
        `<span class="vr-main"><i class="q-dot ${dotClass}" aria-hidden="true"></i><span class="vr-who"><b>${esc(c.who)}</b><span>${esc(c.why)}</span></span></span>` +
        `<span class="vr-acct">${esc(c.accountLabel)}</span>` +
        `<span class="vr-date">${esc(c.date)}</span>` +
        `<span class="vr-stat ${dotClass}">${esc(label)}</span>` +
        `<span class="vr-amt">$${esc(c.amount)}</span></button></li>`
      );
    })
    .join("");

  return (
    `<div class="app-view">` +
    `<div class="d-bar"><div class="crumbs"><span>Workspace</span>${icon("chevron", 14)}<span class="cur">Reconciliations</span></div>` +
    `<div class="v-segs">${filterBtns}</div></div>` +
    `<div class="v-body">` +
    `<div class="v-summary">` +
    `<div class="vs-stat"><span>Reconciled rate</span><b>${matchedPct}%</b><div class="side-meter"><i style="width:${matchedPct}%"></i></div></div>` +
    `<div class="vs-stat"><span>Matched transactions</span><b>${matched.length} of ${all.length}</b><span class="vs-sub">Zero unexplained variance</span></div>` +
    `<div class="vs-stat"><span>Awaiting sign-off</span><b>${open.length}</b><span class="vs-sub">Click any row to open in Review</span></div>` +
    `</div>` +
    `<ul class="v-list">${rows || '<li class="q-empty">No transactions match this filter.</li>'}</ul>` +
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
        `<span class="row"><span class="who"><i class="q-dot ${posted ? "ok" : "accent"}" aria-hidden="true"></i>${esc(c.entryId ?? c.ref)}</span><span class="q-amt">${esc(c.entryTotal ?? c.amount)}</span></span>` +
        `<span class="why">${esc(c.who)} · ${posted ? "Posted" : "Draft"}</span></button></li>`
      );
    })
    .join("");

  const detail = active
    ? (() => {
        const posted = Boolean(active.autoMatched || state.resolved.includes(active.id));
        const lines = active.entry
          .map(
            (l) =>
              `<div class="line"><span class="je-acct"><span class="je-code">${esc(l.code)}</span>` +
              `<span class="je-side ${l.side.toLowerCase()}">${l.side}</span><span>${esc(l.account)}</span></span>` +
              `<span class="je-amt">${esc(l.amount)}</span></div>`,
          )
          .join("");
        return (
          `<div class="d-bar"><div class="crumbs"><span>Journal entries</span>${icon("chevron", 14)}<span class="cur">${esc(active.entryId ?? active.ref)}</span></div>` +
          `<button type="button" class="fi-link" data-jump-case="${active.id}">Open in Review ${icon("arrowRight", 13)}</button></div>` +
          `<div class="d-head"><div><h2 class="d-title">${esc(active.who)} — ${esc(active.why)}</h2>` +
          `<p class="d-sum">${esc(active.date)} · ${esc(active.accountLabel)} · ${posted ? "Posted to general ledger" : "Draft awaiting approval"}</p></div>` +
          (posted
            ? `<span class="d-state ok">${icon("check", 14)} Posted</span>`
            : `<button class="btn btn-accent" type="button" data-approve-id="${active.id}">${esc(active.action)}</button>`) +
          `</div>` +
          `<div class="je-card"><div class="d-col-h"><h3>Ledger lines</h3><span class="col-id">${esc(active.ref)}</span></div>` +
          `<div class="je-list">${lines}<div class="line je-total"><span>Balanced total</span><span>${esc(active.entryTotal ?? active.amount)}</span></div></div></div>` +
          `<div class="je-foot"><p class="dim">${ids(esc(active.summary))}</p></div>`
        );
      })()
    : '<div class="app-clear"><p>No journal entries in this account.</p></div>';

  return (
    `<div class="app-queue">` +
    `<div class="q-head"><h3>General ledger</h3><span class="q-cnt">${postedCount} posted · ${draftCount} draft</span></div>` +
    `<ul>${list}</ul></div>` +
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
        `<li><button type="button" class="q-item" data-ev-item="${esc(d.key)}"${on ? ' aria-current="true"' : ""}>` +
        `<span class="row"><span class="who">${esc(d.doc.title)}</span><span class="q-amt">${esc(d.caseItem.date)}</span></span>` +
        `<span class="why">${esc(d.doc.source)} · ${esc(d.caseItem.ref)}</span></button></li>`
      );
    })
    .join("");

  const detail = active
    ? `<div class="d-bar"><div class="crumbs"><span>Evidence</span>${icon("chevron", 14)}<span class="cur">${esc(active.caseItem.ref)}</span></div>` +
      `<button type="button" class="fi-link" data-jump-case="${active.caseItem.id}">Open linked case ${icon("arrowRight", 13)}</button></div>` +
      `<div class="d-head"><div><h2 class="d-title">${esc(active.doc.title)}</h2>` +
      `<p class="d-sum">${esc(active.doc.source)} · ${esc(active.doc.meta)}</p></div></div>` +
      `<div class="doc-preview doc-preview-full"><div class="doc-rows">` +
      active.doc.rows.map(([k, v]) => `<div class="doc-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join("") +
      `</div>${active.doc.excerpt ? `<p class="doc-excerpt">${esc(active.doc.excerpt)}</p>` : ""}</div>` +
      `<div class="ev-linked"><h3>Linked transaction</h3><p class="dim">${esc(active.caseItem.who)} ($${esc(active.caseItem.amount)}) — ${ids(esc(active.caseItem.summary))}</p></div>`
    : '<div class="app-clear"><p>No evidence documents in this account.</p></div>';

  return (
    `<div class="app-queue">` +
    `<div class="q-head"><h3>Source vault</h3><span class="q-cnt">${docs.length} files</span></div>` +
    `<ul class="ev-scroll">${list}</ul></div>` +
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

    const control = t.linkedToQueue
      ? `<button type="button" class="ck-row${done ? " done" : ""}" data-view="review">` +
        `<span class="ck-box" aria-hidden="true">${done ? icon("check", 12) : ""}</span>` +
        `<span class="ck-txt"><b>${esc(t.title)}</b><span>${esc(detail)}</span></span>` +
        `<span class="ck-owner">${esc(t.owner)}</span></button>`
      : `<button type="button" class="ck-row${done ? " done" : ""}" data-task="${t.id}" aria-pressed="${done}">` +
        `<span class="ck-box" aria-hidden="true">${done ? icon("check", 12) : ""}</span>` +
        `<span class="ck-txt"><b>${esc(t.title)}</b><span>${esc(detail)}</span></span>` +
        `<span class="ck-owner">${esc(t.owner)}</span></button>`;

    return `<li>${control}</li>`;
  }).join("");

  return (
    `<div class="app-view">` +
    `<div class="d-bar"><div class="crumbs"><span>Close checklist</span>${icon("chevron", 14)}<span class="cur">November 2026</span></div>` +
    `<span class="count">${pct}% ready</span></div>` +
    `<div class="v-body">` +
    `<div class="ck-head"><div><h2 class="d-title">November close</h2>` +
    `<p class="d-sum">Tasks update live as you approve entries in Review. Click any manual sign-off item to toggle.</p></div>` +
    `<div class="ck-pct"><b>${pct}%</b><div class="side-meter"><i style="width:${pct}%"></i></div></div></div>` +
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
