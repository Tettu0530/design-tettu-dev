/** Product screen behaviour: pick an exception, review the entry, approve it. */
import { CASES, type Case } from "./cases";
import { renderDetail, renderDone, renderQueue } from "./render";

const app = document.getElementById("app");
const queueEl = document.getElementById("queue");
const doneEl = document.getElementById("done");
const detailEl = document.getElementById("detail");
const countEl = document.getElementById("review-count");
const statusEl = document.getElementById("status");

if (app && queueEl && doneEl && detailEl) {
  let resolved: string[] = [];
  let selected: string | null = CASES[0]?.id ?? null;

  const find = (id: string | null): Case | undefined => CASES.find((c) => c.id === id);
  const pending = (): Case[] => CASES.filter((c) => !resolved.includes(c.id));
  const announce = (msg: string): void => {
    if (statusEl) statusEl.textContent = msg;
  };

  function renderAll(): void {
    const open = pending();
    queueEl!.innerHTML = renderQueue(open, selected);
    doneEl!.innerHTML = renderDone(resolved.map((id) => find(id)).filter((c): c is Case => !!c));
    const index = open.findIndex((c) => c.id === selected);
    detailEl!.innerHTML = renderDetail(find(selected) ?? null, { index: Math.max(index, 0), total: open.length });
    if (countEl) countEl.textContent = String(open.length);
  }

  function select(id: string): void {
    selected = id;
    renderAll();
    const c = find(id);
    if (c) announce(`Showing ${c.who}: ${c.why}`);
  }

  /** Move to the previous / next exception that is still waiting. */
  function step(dir: 1 | -1): void {
    const open = pending();
    if (open.length < 2) return;
    const i = open.findIndex((c) => c.id === selected);
    const next = open[(i + dir + open.length) % open.length];
    if (next) {
      select(next.id);
      detailEl!.querySelector<HTMLElement>(`[data-nav="${dir === 1 ? "next" : "prev"}"]`)?.focus({ preventScroll: true });
    }
  }

  function approve(): void {
    const c = find(selected);
    if (!c) return;
    resolved.push(c.id);
    const next = pending()[0];
    selected = next ? next.id : null;
    renderAll();
    announce(`${c.who} approved. ${next ? `${pending().length} left.` : "The queue is clear."}`);
    const target = next
      ? queueEl!.querySelector<HTMLElement>('[aria-current="true"]')
      : detailEl!.querySelector<HTMLElement>("[data-reset]");
    target?.focus({ preventScroll: true });
  }

  function reset(): void {
    resolved = [];
    const first = CASES[0];
    if (first) select(first.id);
    queueEl!.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
  }

  app.addEventListener("click", (e) => {
    const target = e.target as Element;
    const item = target.closest<HTMLElement>("[data-case]");
    if (item) {
      select(item.dataset.case ?? "");
      item.focus({ preventScroll: true });
      return;
    }
    const nav = target.closest<HTMLElement>("[data-nav]");
    if (nav) {
      step(nav.dataset.nav === "next" ? 1 : -1);
      return;
    }
    if (target.closest("[data-approve]")) approve();
    else if (target.closest("[data-reset]")) reset();
  });
}
