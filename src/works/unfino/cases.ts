/** Made-up exceptions shown in the Unfino product screen. All names and amounts are fictional. */

export type Tone = "ok" | "warn";

export interface FlowPart {
  label: string;
  /** Already formatted, e.g. "18,400.00". */
  amt: string;
  /** Relative width in the bar. */
  w: number;
  kind?: "missing" | "diff";
}

export interface Case {
  id: string;
  who: string;
  amount: string;
  why: string;
  summary: string;
  action: string;
  top: { label: string; amt: string };
  parts: FlowPart[];
  note: { text: string; status: string; tone: Tone };
  /** [account line, amount] */
  entry: [string, string][];
  noEntry?: string;
  /** `{like this}` marks a document reference. */
  evidence: string[];
}

export const CASES: Case[] = [
  {
    id: "halden",
    who: "Halden Supply",
    amount: "41,267.50",
    why: "One wire, three invoices",
    summary: "Halden Supply paid three invoices together, and the bank kept $25.00 as a wire fee.",
    action: "Approve entry",
    top: { label: "Wire received, Nov 28", amt: "$41,267.50" },
    parts: [
      { label: "INV-1042", amt: "18,400.00", w: 18400 },
      { label: "INV-1047", amt: "14,250.00", w: 14250 },
      { label: "INV-1051", amt: "8,642.50", w: 8642.5 },
    ],
    note: { text: "Invoices 41,292.50, less wire fee 25.00", status: "Balanced", tone: "ok" },
    entry: [
      ["Debit Cash", "41,267.50"],
      ["Debit Bank fees", "25.00"],
      ["Credit Accounts receivable", "41,292.50"],
    ],
    evidence: [
      "No single invoice matched the wire.",
      "The {remittance email} lists all three invoices.",
      "The {bank advice} shows the $25.00 fee.",
    ],
  },
  {
    id: "norwick",
    who: "Norwick Freight",
    amount: "2,180.00",
    why: "Possible duplicate bill",
    summary: "Norwick Freight billed the same PO twice, 16 days apart. Unfino paused the second payment.",
    action: "Hold payment",
    top: { label: "Payment request, BILL-3342", amt: "$2,180.00" },
    parts: [{ label: "BILL-3318, paid Nov 7", amt: "2,180.00", w: 1 }],
    note: { text: "Same PO, same amount", status: "Likely duplicate", tone: "warn" },
    entry: [],
    noEntry: "No entry is needed. The payment on BILL-3342 stays on hold until you decide.",
    evidence: [
      "Both bills cite {PO 7710}.",
      "BILL-3318 is dated {Nov 3} and BILL-3342 is dated {Nov 19}.",
      "No credit note was found.",
    ],
  },
  {
    id: "card",
    who: "Card ending 4471",
    amount: "318.40",
    why: "Receipt is missing",
    summary:
      "A card charge at Fieldstone Travel has no receipt. Unfino asked the cardholder and booked the charge as pending.",
    action: "Post as pending",
    top: { label: "Card charge, Nov 21", amt: "$318.40" },
    parts: [{ label: "Receipt", amt: "Missing", w: 1, kind: "missing" }],
    note: { text: "Cardholder asked on Nov 22, no reply yet", status: "Waiting", tone: "warn" },
    entry: [
      ["Debit Travel", "318.40"],
      ["Credit Cards payable", "318.40"],
    ],
    evidence: [
      "The {card statement} shows Fieldstone Travel on Nov 21.",
      "No receipt was found in {email or expense uploads}.",
      "The charge fits the cardholder’s {travel policy}.",
    ],
  },
  {
    id: "lindmark",
    who: "Lindmark AB",
    amount: "96.12",
    why: "Exchange rate difference",
    summary:
      "The payment to Lindmark AB cost $96.12 more than the invoice was booked at, because the exchange rate moved.",
    action: "Approve entry",
    top: { label: "Cash paid, Nov 26", amt: "$4,308.52" },
    parts: [
      { label: "INV-0921, as booked", amt: "4,212.40", w: 4212.4 },
      { label: "Rate difference", amt: "96.12", w: 96.12, kind: "diff" },
    ],
    note: { text: "Booked 4,212.40, paid 4,308.52", status: "Balanced", tone: "ok" },
    entry: [
      ["Debit Accounts payable", "4,212.40"],
      ["Debit Exchange loss", "96.12"],
      ["Credit Cash", "4,308.52"],
    ],
    evidence: [
      "The {bank statement} shows 4,308.52 leaving on Nov 26.",
      "Invoice {INV-0921} was booked at 4,212.40 on Nov 12.",
      "The difference matches the {rate on the bank advice}.",
    ],
  },
];

/** Already matched today: [who, amount] */
export const BASE_DONE: [string, string][] = [
  ["November payroll", "128,904.16"],
  ["December lease", "22,500.00"],
  ["Card settlement", "9,417.83"],
  ["Insurance premium", "3,150.00"],
];
