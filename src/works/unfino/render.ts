/**
 * HTML for the product screen. Pure functions with no DOM access, so the same code
 * renders the first view at build time (Astro) and every update in the browser.
 */
import { BASE_DONE, type Case } from "./cases";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

const withRefs = (s: string): string => esc(s).replace(/\{([^}]+)\}/g, '<span class="ref">$1</span>');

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

/** The detail pane. `null` means every exception has been decided. */
export function renderDetail(c: Case | null): string {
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

  return (
    `<div class="d-head"><div><h2 class="d-title">${esc(c.why)}</h2>` +
    `<p class="d-sum">${esc(c.summary)}</p></div>` +
    `<button class="btn btn-accent" type="button" data-approve>${esc(c.action)}</button></div>` +
    `<div class="flow"><div class="flow-top"><span>${esc(c.top.label)}</span><span class="amt">${esc(c.top.amt)}</span></div>` +
    `<div class="flow-parts">${parts}</div>` +
    `<p class="flow-note"><span>${esc(c.note.text)}</span><span class="${c.note.tone}">${esc(c.note.status)}</span></p></div>` +
    `<div class="d-grid"><div class="d-col"><h3>Proposed entry</h3>${entry}</div>` +
    `<div class="d-col"><h3>Evidence</h3>${evidence}</div></div>`
  );
}
