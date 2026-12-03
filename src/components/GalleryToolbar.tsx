import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { GlassLayer } from "./liquid-glass/glass-layer";
import { GlassSelect } from "./liquid-glass/glass-select";
import { GlassTabs } from "./liquid-glass/glass-tabs";

export interface GalleryToolbarProps {
  categories: string[];
  totalWorks: number;
}

type Tone = "all" | "dark" | "light";
type Sort = "newest" | "oldest" | "name";

const TONE_OPTIONS = [
  { value: "all" as const, label: "すべて" },
  { value: "dark" as const, label: "ダーク" },
  { value: "light" as const, label: "ライト" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "新しい順" },
  { value: "oldest", label: "古い順" },
  { value: "name", label: "名前順 (A–Z)" },
];

export function GalleryToolbar({ categories, totalWorks }: GalleryToolbarProps) {
  const [query, setQuery] = useState("");
  const [tone, setTone] = useState<Tone>("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [hydrated, setHydrated] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  const categoryOptions = useMemo(
    () => [
      { value: "all", label: "すべてのカテゴリ" },
      ...categories.map((c) => ({ value: c, label: c })),
    ],
    [categories],
  );

  // Restore initial state from URL search params on mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const t = params.get("tone");
    const c = params.get("cat");
    const s = params.get("sort");

    if (q) setQuery(q);
    if (t === "dark" || t === "light") setTone(t);
    if (c && categories.includes(c)) setCategory(c);
    if (s === "oldest" || s === "name") setSort(s);
    setHydrated(true);
  }, [categories]);

  const resetAll = useCallback(() => {
    setQuery("");
    setTone("all");
    setCategory("all");
    setSort("newest");
    searchRef.current?.focus({ preventScroll: true });
  }, []);

  // Wire reset button inside static Astro empty state + global keyboard shortcuts.
  useEffect(() => {
    const resetBtn = document.querySelector<HTMLButtonElement>("[data-reset-filters]");
    resetBtn?.addEventListener("click", resetAll);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const active = document.activeElement;
        const isEditable =
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement ||
          (active instanceof HTMLElement && active.isContentEditable);
        if (!isEditable) {
          e.preventDefault();
          searchRef.current?.focus();
          searchRef.current?.select();
        }
      } else if (e.key === "Escape" && document.activeElement === searchRef.current) {
        if (searchRef.current?.value) {
          setQuery("");
        } else {
          searchRef.current?.blur();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      resetBtn?.removeEventListener("click", resetAll);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [resetAll]);

  // Apply filter, sort, live count, empty state, and URL query sync.
  useEffect(() => {
    if (!hydrated) return;

    const listEl = document.querySelector<HTMLUListElement>("[data-works-list]");
    const countEl = document.querySelector<HTMLElement>("[data-works-count]");
    const emptyEl = document.querySelector<HTMLElement>("[data-works-empty]");
    const items = listEl ? Array.from(listEl.querySelectorAll<HTMLLIElement>("[data-work-item]")) : [];

    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matched: HTMLLIElement[] = [];

    for (const item of items) {
      const itemTone = item.dataset.tone ?? "";
      const itemCat = item.dataset.category ?? "";
      const haystack = item.dataset.search ?? "";

      const okTone = tone === "all" || itemTone === tone;
      const okCat = category === "all" || itemCat === category;
      const okQuery = tokens.length === 0 || tokens.every((tk) => haystack.includes(tk));

      const show = okTone && okCat && okQuery;
      item.hidden = !show;
      if (show) matched.push(item);
    }

    if (listEl) {
      matched.sort((a, b) => {
        if (sort === "name") {
          return (a.dataset.name ?? "").localeCompare(b.dataset.name ?? "", "en");
        }
        const yearA = Number(a.dataset.year ?? 0);
        const yearB = Number(b.dataset.year ?? 0);
        const orderA = Number(a.dataset.order ?? 0);
        const orderB = Number(b.dataset.order ?? 0);
        if (sort === "oldest") {
          return yearA !== yearB ? yearA - yearB : orderB - orderA;
        }
        return yearA !== yearB ? yearB - yearA : orderA - orderB;
      });
      for (const el of matched) listEl.appendChild(el);
    }

    const total = items.length || totalWorks;
    const isFiltered = tokens.length > 0 || tone !== "all" || category !== "all";
    if (countEl) {
      countEl.textContent = isFiltered ? `${matched.length} / ${total} 件を表示中` : `${total} 件を表示中`;
    }
    if (emptyEl) {
      emptyEl.hidden = matched.length > 0;
    }

    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (tone !== "all") params.set("tone", tone);
    if (category !== "all") params.set("cat", category);
    if (sort !== "newest") params.set("sort", sort);
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, [hydrated, query, tone, category, sort, totalWorks]);

  const hasQuery = query.length > 0;

  return (
    <div className="g-toolbar" role="search" aria-label="作品の検索と絞り込み">
      <label
        className="g-search rounded-full border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900"
        data-glass-host=""
      >
        <GlassLayer material="clear" tint={0.62} swell={false} pull={false} />
        <svg
          className="g-search-ic"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={searchRef}
          type="search"
          name="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="作品名・キーワードで検索..."
          autoComplete="off"
          spellCheck={false}
          aria-label="作品名やキーワードで検索"
          data-gallery-search=""
        />
        <button
          className="g-search-clear"
          type="button"
          data-search-clear=""
          aria-label="検索語をクリア"
          hidden={!hasQuery}
          onClick={() => {
            setQuery("");
            searchRef.current?.focus();
          }}
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" />
          </svg>
        </button>
        <kbd className="g-kbd" aria-hidden="true">
          /
        </kbd>
      </label>

      <div className="g-filters">
        <GlassTabs<Tone>
          aria-label="トーンで絞り込み"
          size="lg"
          value={tone}
          onValueChange={setTone}
          options={TONE_OPTIONS}
          className="g-tone-tabs"
        />

        <GlassSelect
          label="カテゴリ"
          options={categoryOptions}
          value={category}
          onValueChange={(next) => setCategory(next ?? "all")}
          className="g-select-field g-select-cat"
        />

        <GlassSelect
          label="並び替え"
          options={SORT_OPTIONS}
          value={sort}
          onValueChange={(next) => setSort((next as Sort | null) ?? "newest")}
          className="g-select-field g-select-sort"
        />
      </div>
    </div>
  );
}

export default GalleryToolbar;
