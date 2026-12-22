/** Small line icons (16px grid) drawn for the product screen. Returned as strings so build and browser share them. */

const PATHS = {
  inbox:
    '<path d="M2.5 9.5h3l1 1.5h3l1-1.5h3"/><path d="M2.5 9.5 4 4.2a1 1 0 0 1 .95-.7h6.1a1 1 0 0 1 .95.7l1.5 5.3v3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-3z"/>',
  match:
    '<path d="M3 6.5V6a2 2 0 0 1 2-2h7"/><path d="m10 2 2 2-2 2"/><path d="M13 9.5V10a2 2 0 0 1-2 2H4"/><path d="m6 14-2-2 2-2"/>',
  book: '<path d="M4 2.5h8v11H4.8A1.3 1.3 0 0 1 3.5 12.2V3A.5.5 0 0 1 4 2.5z"/><path d="M6 5.5h4M6 8h4"/>',
  clip: '<path d="m11.5 7.5-4 4a2.1 2.1 0 0 1-3-3l5-5a1.4 1.4 0 0 1 2 2l-5 5a.7.7 0 0 1-1-1l4-4"/>',
  checklist:
    '<path d="m3 4.5 1 1 1.8-2"/><path d="M8 4.5h5"/><path d="m3 10.5 1 1 1.8-2"/><path d="M8 10.5h5"/>',
  bank: '<path d="M2.5 6 8 2.5 13.5 6z"/><path d="M4 7.5v4M8 7.5v4M12 7.5v4M2.5 13.5h11"/>',
  people:
    '<circle cx="6" cy="5.5" r="2.2"/><path d="M2 13c0-2.2 1.8-3.5 4-3.5s4 1.3 4 3.5"/><path d="M10.5 3.6a2.2 2.2 0 0 1 0 3.8M12 9.7c1.2.5 2 1.5 2 3.3"/>',
  card: '<rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="M2 6.5h12M4.5 10h2.5"/>',
  chevron: '<path d="m6 3.5 4.5 4.5L6 12.5"/>',
  up: '<path d="M8 13V3M4 7l4-4 4 4"/>',
  down: '<path d="M8 3v10M4 9l4 4 4-4"/>',
  check: '<path d="m3.5 8.5 3 3 6-7"/>',
  dot: '<circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/>',
  file: '<path d="M4 2.5h5l3 3v8a.8.8 0 0 1-.8.8H4.8a.8.8 0 0 1-.8-.8v-10.2a.8.8 0 0 1 .8-.8z"/><path d="M9 2.5v3h3M6 8.5h4M6 11h2.5"/>',
  undo: '<path d="M4 6.5h6a3 3 0 1 1 0 6H7"/><path d="m6.5 4-2.5 2.5L6.5 9"/>',
  close: '<path d="m4.5 4.5 7 7M11.5 4.5l-7 7"/>',
  send: '<path d="M8 12.5V3.5M4.5 7 8 3.5 11.5 7"/>',
  arrowRight: '<path d="M3.5 8h9M9 4.5 12.5 8 9 11.5"/>',
  flag: '<path d="M4 2.5v11M4 3.5h8l-1.5 2.5L12 8.5H4"/>',
  shield: '<path d="M8 2.2 13 4.2v3.6c0 3.1-2.1 5.1-5 6-2.9-.9-5-2.9-5-6V4.2L8 2.2z"/><path d="m5.8 8.1 1.5 1.5 3-3.2"/>',
  spark: '<path d="M8 2.5 9.2 6.8 13.5 8 9.2 9.2 8 13.5 6.8 9.2 2.5 8 6.8 6.8z"/>',
} as const;

export type IconName = keyof typeof PATHS;

export function icon(name: IconName, size = 16): string {
  return (
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" ` +
    `stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name]}</svg>`
  );
}

/** The Unfino symbol (a U-shaped trail ending in a node), sized by height. */
export function mark(height = 16): string {
  const w = Math.round((height * 31.5) / 37.5);
  return (
    `<svg class="ic" width="${w}" height="${height}" viewBox="9.5 4 31.5 37.5" aria-hidden="true" focusable="false">` +
    '<path d="M12 9V27A12 12 0 0 0 36 27V9" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="36" cy="9" r="5" fill="#8b93ff"/></svg>'
  );
}
