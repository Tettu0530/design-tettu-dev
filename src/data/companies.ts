import raw from "./companies.json";

/** Fictional companies shared by every work. See companies.json for notes and the todo list. */
export interface Company {
  id: string;
  name: string;
  industry: string;
  hq: string;
  description: string;
  logo: string;
}

export const companies: Company[] = raw.companies;

export function company(id: string): Company {
  const c = companies.find((c) => c.id === id);
  if (!c) throw new Error(`Unknown company id: ${id}`);
  return c;
}

/** "Northlane Inc." -> "Northlane" (for logo walls and quote attributions). */
export function shortName(c: Company): string {
  return c.name.replace(/\s+Inc\.$/, "");
}
