/**
 * HTML for the product screen. Pure functions with no DOM access, so the same code
 * renders the first view at build time (Astro) and every update in the browser.
 */
import { BASE_DONE, type Case } from "./cases";
import { icon, mark } from "./icons";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

/** Keep document IDs such as "INV-1051" on one line. */
const ids = (s: string): string => s.replace(/\b([A-Z]{2,4}-\d{3,4})\b/g, '<span class="nw">$1</span>');

const withRefs = (s: string): string => ids(esc(s).replace(/\{([^}]+)\}/g, '<span class="ref">$1</span>'));

/** The "Needs your decision" list. */
export function renderQueue(open: Case[], selectedId: string | null): string {
  if (open.length === 0) return '<li class="q-empty">Nothing needs your decision.</li>';
  return open
    .map(
      (c) =>
        `<li><button class="q-item" type="button" data-case="${c.id}"${c.id === selectedId ? ' aria-current="true"' : ""}>` +
        `<span class="row"><span class="who">${esc(c.who)}</span><span>${c.amount}</span></span>` +
        `<span class="why">${esc(c.why)}</span></button></li>`,
    )
    .join("");
}

/** The "Matched today" list. `resolved` is in approval order; the newest shows first. */
export function renderDone(resolved: Case[]): string {
  const added: [string, string][] = resolved
    .slice()
    .reverse()
    .map((c) => [c.who, c.amount]);
  return [...added, ...BASE_DONE]
    .map(([who, amount]) => `<li class="q-done"><span>${esc(who)}</span><span>${amount}</span></li>`)
    .join("");
}

/** Position of the open exception among the ones still waiting (zero-based). */
export interface Position {
  index: number;
  total: number;
}

/** The detail pane. `null` means every exception has been decided. */
export function renderDetail(c: Case | null, pos: Position = { index: 0, total: 1 }): string {
  if (!c) {
    return (
      '<div class="app-clear"><h2 class="d-title">The queue is clear</h2>' +
      "<p>Every exception has a decision. Unfino keeps matching as new transactions arrive.</p>" +
      '<button class="btn btn-quiet" type="button" data-reset>Replay the demo</button></div>'
    );
  }

  const parts = c.parts
    .map(
      (p) =>
        `<div class="flow-part${p.kind ? ` ${p.kind}` : ""}" style="flex: ${p.w} 1 0">` +
        `<span class="lab">${esc(p.label)}</span><span class="amt">${esc(p.amt)}</span></div>`,
    )
    .join("");

  const entry = c.entry.length
    ? c.entry.map(([line, amt]) => `<div class="line"><span>${esc(line)}</span><span>${amt}</span></div>`).join("")
    : `<div class="dim">${esc(c.noEntry ?? "")}</div>`;

  const evidence = c.evidence.map((e) => `<div class="dim">${withRefs(e)}</div>`).join("");

  const last = c.activity.length - 1;
  const activity = c.activity
    .map((a, i) =>
      i === last
        ? `<li class="wait"><span class="mk">${icon("dot", 16)}</span><span>${ids(esc(a))}</span></li>`
        : `<li><span class="mk">${icon("check", 16)}</span><span>${ids(esc(a))}</span></li>`,
    )
    .join("");

  const bar =
    `<div class="d-bar"><div class="crumbs"><span>Review</span>${icon("chevron", 14)}` +
    `<span class="cur">${esc(c.ref)}</span></div>` +
    `<div class="d-nav"><span class="count">${pos.index + 1} / ${pos.total}</span>` +
    `<button type="button" data-nav="prev" aria-label="Previous exception">${icon("up")}</button>` +
    `<button type="button" data-nav="next" aria-label="Next exception">${icon("down")}</button></div></div>`;

  const agent =
    `<aside class="agent" aria-label="Unfino activity"><div class="agent-head">${mark(14)}` +
    `<b>Unfino</b><span>Activity</span></div><ol>${activity}</ol></aside>`;

  return (
    bar +
    `<div class="d-head"><div><h2 class="d-title">${esc(c.why)}</h2>` +
    `<p class="d-sum">${ids(esc(c.summary))}</p></div>` +
    `<button class="btn btn-accent" type="button" data-approve>${esc(c.action)}</button></div>` +
    `<div class="flow"><div class="flow-top"><span>${esc(c.top.label)}</span><span class="amt">${esc(c.top.amt)}</span></div>` +
    `<div class="flow-parts">${parts}</div>` +
    `<p class="flow-note"><span>${esc(c.note.text)}</span><span class="${c.note.tone}">${esc(c.note.status)}</span></p></div>` +
    `<div class="d-grid"><div class="d-col"><h3>Proposed entry</h3>${entry}</div>` +
    `<div class="d-col"><h3>Evidence</h3>${evidence}</div></div>` +
    agent
  );
}
