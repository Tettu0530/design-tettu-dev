/** Made-up exceptions, matched transactions, evidence excerpts and close tasks for the Unfino product screen. */

export type Tone = "ok" | "warn";
export type AccountId = "operating" | "payroll" | "cards";

export interface FlowPart {
  label: string;
  /** Already formatted, e.g. "18,400.00". */
  amt: string;
  /** Relative width in the bar. */
  w: number;
  kind?: "missing" | "diff";
  /** Shown when the user selects this segment in the matching bar. */
  detail: string;
  meta: string;
  /** Optional evidence key to jump straight to the backing document. */
  docKey?: string;
}

export interface EntryLine {
  code: string;
  account: string;
  side: "DR" | "CR";
  amount: string;
}

export interface EvidenceDoc {
  title: string;
  source: string;
  meta: string;
  rows: [string, string][];
  excerpt?: string;
}

export interface ActivityStep {
  text: string;
  time: string;
}

export interface QuickQuestion {
  q: string;
  a: string;
}

export interface Case {
  id: string;
  /** Shown in the breadcrumb, e.g. "EXC-0141". */
  ref: string;
  who: string;
  amount: string;
  date: string;
  account: AccountId;
  accountLabel: string;
  why: string;
  summary: string;
  action: string;
  entryId?: string;
  entryTotal?: string;
  top: { label: string; amt: string };
  parts: FlowPart[];
  note: { text: string; status: string; tone: Tone };
  entry: EntryLine[];
  noEntry?: string;
  /** `{like this}` marks a clickable evidence reference whose key matches `docs`. */
  evidence: string[];
  docs: Record<string, EvidenceDoc>;
  /** What the agent did, oldest first. For open exceptions, the last line is what it is waiting for. */
  activity: ActivityStep[];
  quickQuestions: QuickQuestion[];
  /** True for items already reconciled automatically before the user opened the screen. */
  autoMatched?: boolean;
}

export interface CloseTask {
  id: string;
  title: string;
  owner: string;
  detail: string;
  /** Linked to live exception count when true. */
  linkedToQueue?: boolean;
  defaultDone: boolean;
}

export const ACCOUNTS: { id: AccountId; label: string; suffix: string; icon: "bank" | "people" | "card" }[] = [
  { id: "operating", label: "Operating", suffix: "··4812", icon: "bank" },
  { id: "payroll", label: "Payroll", suffix: "··9041", icon: "people" },
  { id: "cards", label: "Corporate cards", suffix: "··4471", icon: "card" },
];

export const CASES: Case[] = [
  {
    id: "halden",
    ref: "EXC-0141",
    who: "Halden Supply",
    amount: "41,267.50",
    date: "Nov 28",
    account: "operating",
    accountLabel: "Operating ··4812",
    why: "One wire, three invoices",
    summary: "Halden Supply paid three invoices together, and the bank kept $25.00 as a wire fee.",
    action: "Approve entry",
    entryId: "JE-1862",
    entryTotal: "41,292.50",
    top: { label: "Wire received, Nov 28", amt: "$41,267.50" },
    parts: [
      {
        label: "INV-1042",
        amt: "18,400.00",
        w: 18400,
        detail: "Issued Nov 4 · Precision valves & fasteners · Net 30",
        meta: "PO-7640 · Matched via remittance email",
        docKey: "remittance email",
      },
      {
        label: "INV-1047",
        amt: "14,250.00",
        w: 14250,
        detail: "Issued Nov 11 · Assembly line spares · Net 30",
        meta: "PO-7682 · Matched via remittance email",
        docKey: "remittance email",
      },
      {
        label: "INV-1051",
        amt: "8,642.50",
        w: 8642.5,
        detail: "Issued Nov 16 · Q4 maintenance kit · Net 30",
        meta: "PO-7704 · $25.00 wire fee deducted at clearing",
        docKey: "bank advice",
      },
    ],
    note: { text: "Invoices 41,292.50, less wire fee 25.00", status: "Balanced", tone: "ok" },
    entry: [
      { code: "1010", account: "Cash — Operating", side: "DR", amount: "41,267.50" },
      { code: "6420", account: "Bank & wire fees", side: "DR", amount: "25.00" },
      { code: "1200", account: "Accounts receivable", side: "CR", amount: "41,292.50" },
    ],
    evidence: [
      "No single invoice matched the wire.",
      "The {remittance email} lists all three invoices.",
      "The {bank advice} shows the $25.00 fee.",
    ],
    docs: {
      "remittance email": {
        title: "Remittance advice — Halden Supply",
        source: "Email · ap@haldensupply.com",
        meta: "Nov 28, 09:11 AM · Ref WIRE-88412",
        rows: [
          ["INV-1042 (Nov 4)", "$18,400.00"],
          ["INV-1047 (Nov 11)", "$14,250.00"],
          ["INV-1051 (Nov 16)", "$8,642.50"],
          ["Remitted gross", "$41,292.50"],
        ],
        excerpt: "“Combined wire initiated for open November invoices. Intermediary bank fee applied per standard terms.”",
      },
      "bank advice": {
        title: "Incoming domestic wire advice",
        source: "Cindral Bank · Operating ··4812",
        meta: "Nov 28, 09:14 AM · Trace 0928441082",
        rows: [
          ["Originating amount", "$41,292.50"],
          ["Incoming wire fee", "-$25.00"],
          ["Net credited", "$41,267.50"],
        ],
        excerpt: "Originator: HALDEN SUPPLY MILWAUKEE WI · Clearing fee debited at settlement.",
      },
    },
    activity: [
      { text: "Read 3 invoices and the remittance email", time: "09:14" },
      { text: "Matched the wire to INV-1042, INV-1047 and INV-1051", time: "09:14" },
      { text: "Drafted entry JE-1862", time: "09:15" },
      { text: "Waiting for your approval", time: "Now" },
    ],
    quickQuestions: [
      {
        q: "Why was $25 deducted?",
        a: "Cindral Bank assessed a $25.00 incoming wire fee on trace 0928441082. Under your chart of accounts policy, fees under $50 post to 6420 Bank & wire fees.",
      },
      {
        q: "Check prior wires from Halden",
        a: "Halden Supply sent 3 bundled wires this quarter (Sep 27, Oct 29, Nov 28). Each had the same $25.00 clearing fee and matched within $0.00.",
      },
    ],
  },
  {
    id: "norwick",
    ref: "EXC-0142",
    who: "Norwick Freight",
    amount: "2,180.00",
    date: "Nov 19",
    account: "operating",
    accountLabel: "Operating ··4812",
    why: "Possible duplicate bill",
    summary: "Norwick Freight billed the same PO twice, 16 days apart. Unfino paused the second payment.",
    action: "Hold payment",
    top: { label: "Payment request, BILL-3342", amt: "$2,180.00" },
    parts: [
      {
        label: "BILL-3318, paid Nov 7",
        amt: "2,180.00",
        w: 1,
        detail: "Cleared via ACH #44912 · Freight lane Memphis → Indianapolis",
        meta: "PO 7710 · Already settled on Nov 7",
        docKey: "PO 7710",
      },
    ],
    note: { text: "Same PO, same amount", status: "Likely duplicate", tone: "warn" },
    entry: [],
    noEntry: "No entry is needed. The payment on BILL-3342 stays on hold until you decide.",
    evidence: [
      "Both bills cite {PO 7710}.",
      "BILL-3318 is dated {Nov 3} and BILL-3342 is dated {Nov 19}.",
      "No credit note was found.",
    ],
    docs: {
      "PO 7710": {
        title: "Purchase Order PO-7710",
        source: "Procurement · Northlane Inc.",
        meta: "Issued Oct 30 · 1 shipment authorized",
        rows: [
          ["Carrier", "Norwick Freight"],
          ["Lane", "Memphis, TN → Indianapolis, IN"],
          ["Authorized total", "$2,180.00"],
          ["Bills matched", "BILL-3318 (Paid), BILL-3342 (Held)"],
        ],
        excerpt: "Single-shipment LTL freight order. Receiving log confirms 1 delivery on Nov 2.",
      },
      "Nov 3": {
        title: "BILL-3318 — Settled invoice",
        source: "AP Ledger · Paid Nov 7",
        meta: "ACH batch #44912 · Cleared Operating ··4812",
        rows: [
          ["Invoice date", "Nov 3"],
          ["PO reference", "PO-7710"],
          ["Amount paid", "$2,180.00"],
        ],
      },
      "Nov 19": {
        title: "BILL-3342 — Paused payment request",
        source: "AP Inbox · billing@norwickfreight.com",
        meta: "Received Nov 19 · Auto-held by duplicate rule",
        rows: [
          ["Invoice date", "Nov 19"],
          ["PO reference", "PO-7710"],
          ["Amount requested", "$2,180.00"],
        ],
        excerpt: "Line item weight (4,120 lb) and BOL #NF-90218 are identical to BILL-3318.",
      },
    },
    activity: [
      { text: "Compared BILL-3342 with earlier bills from Norwick Freight", time: "08:42" },
      { text: "Found BILL-3318 with the same PO and amount", time: "08:42" },
      { text: "Paused the payment run for BILL-3342", time: "08:43" },
      { text: "Waiting for your decision", time: "Now" },
    ],
    quickQuestions: [
      {
        q: "Did warehouse log a second delivery?",
        a: "No. Receiving records show a single pallet intake under BOL #NF-90218 on Nov 2, with no subsequent shipment for PO-7710.",
      },
      {
        q: "Draft vendor inquiry",
        a: "Draft ready for billing@norwickfreight.com: citing ACH #44912 (Nov 7) for BILL-3318 and requesting void/credit memo on BILL-3342.",
      },
    ],
  },
  {
    id: "card",
    ref: "EXC-0143",
    who: "Card ending 4471",
    amount: "318.40",
    date: "Nov 21",
    account: "cards",
    accountLabel: "Corporate cards ··4471",
    why: "Receipt is missing",
    summary:
      "A card charge at Fieldstone Travel has no receipt. Unfino asked the cardholder and booked the charge as pending.",
    action: "Post as pending",
    entryId: "JE-1864",
    entryTotal: "318.40",
    top: { label: "Card charge, Nov 21", amt: "$318.40" },
    parts: [
      {
        label: "Receipt",
        amt: "Missing",
        w: 1,
        kind: "missing",
        detail: "Reminder sent to M. Takahashi on Nov 22 · Follow-up scheduled Nov 29",
        meta: "Merchant: Fieldstone Travel · MCC 4511",
        docKey: "email or expense uploads",
      },
    ],
    note: { text: "Cardholder asked on Nov 22, no reply yet", status: "Waiting", tone: "warn" },
    entry: [
      { code: "6210", account: "Travel & lodging", side: "DR", amount: "318.40" },
      { code: "2110", account: "Corporate cards payable", side: "CR", amount: "318.40" },
    ],
    evidence: [
      "The {card statement} shows Fieldstone Travel on Nov 21.",
      "No receipt was found in {email or expense uploads}.",
      "The charge fits the cardholder’s {travel policy}.",
    ],
    docs: {
      "card statement": {
        title: "Card transaction #TX-4471-809",
        source: "Cindral Corporate Card ··4471",
        meta: "Posted Nov 21 · Holder: M. Takahashi",
        rows: [
          ["Merchant", "FIELDSTONE TRAVEL CHICAGO IL"],
          ["Category", "Air & rail booking (MCC 4511)"],
          ["Amount", "$318.40"],
        ],
      },
      "email or expense uploads": {
        title: "Receipt outreach log",
        source: "Unfino Collector · Automated follow-up",
        meta: "Last checked Nov 28, 08:00 AM",
        rows: [
          ["Gmail / receipt inbox", "0 matching attachments"],
          ["Expense portal", "No upload found"],
          ["Cardholder pinged", "Nov 22, 10:15 AM (unread)"],
        ],
      },
      "travel policy": {
        title: "Travel & Expense Policy §4.2",
        source: "Northlane Finance Handbook",
        meta: "Updated Q3 · Auto-checked",
        rows: [
          ["Domestic air/rail cap", "$650.00 / trip"],
          ["Receipt threshold", "Required over $75.00"],
          ["Pending close treatment", "Accrue & flag for post-close upload"],
        ],
      },
    },
    activity: [
      { text: "Found no receipt for the Nov 21 charge", time: "Nov 22" },
      { text: "Asked the cardholder by email on Nov 22", time: "Nov 22" },
      { text: "Booked the charge as pending", time: "Nov 27" },
      { text: "Waiting for a receipt", time: "Now" },
    ],
    quickQuestions: [
      {
        q: "Can we close without the receipt?",
        a: "Yes. Posting JE-1864 accrues the $318.40 expense into November while keeping a post-close evidence flag open for M. Takahashi.",
      },
      {
        q: "Send a second reminder",
        a: "Queued a gentle follow-up to M. Takahashi referencing Fieldstone Travel ($318.40, Nov 21) with a direct upload link.",
      },
    ],
  },
  {
    id: "lindmark",
    ref: "EXC-0144",
    who: "Lindmark AB",
    amount: "96.12",
    date: "Nov 26",
    account: "operating",
    accountLabel: "Operating ··4812",
    why: "Exchange rate difference",
    summary:
      "The payment to Lindmark AB cost $96.12 more than the invoice was booked at, because the exchange rate moved.",
    action: "Approve entry",
    entryId: "JE-1865",
    entryTotal: "4,308.52",
    top: { label: "Cash paid, Nov 26", amt: "$4,308.52" },
    parts: [
      {
        label: "INV-0921, as booked",
        amt: "4,212.40",
        w: 4212.4,
        detail: "SEK 45,200.00 booked at 0.093195 USD/SEK on Nov 12",
        meta: "Hydraulic manifold order · Lindmark AB (Gothenburg)",
        docKey: "INV-0921",
      },
      {
        label: "Rate difference",
        amt: "96.12",
        w: 96.12,
        kind: "diff",
        detail: "Settled at 0.095321 USD/SEK (+2.28% FX movement)",
        meta: "Realized FX loss · Auto-coded to 7410",
        docKey: "rate on the bank advice",
      },
    ],
    note: { text: "Booked 4,212.40, paid 4,308.52", status: "Balanced", tone: "ok" },
    entry: [
      { code: "2000", account: "Accounts payable", side: "DR", amount: "4,212.40" },
      { code: "7410", account: "Realized exchange loss", side: "DR", amount: "96.12" },
      { code: "1010", account: "Cash — Operating", side: "CR", amount: "4,308.52" },
    ],
    evidence: [
      "The {bank statement} shows 4,308.52 leaving on Nov 26.",
      "Invoice {INV-0921} was booked at 4,212.40 on Nov 12.",
      "The difference matches the {rate on the bank advice}.",
    ],
    docs: {
      "bank statement": {
        title: "Outgoing international wire",
        source: "Cindral Bank · Operating ··4812",
        meta: "Nov 26 · SWIFT SEB-881204",
        rows: [
          ["Beneficiary", "Lindmark AB, Gothenburg"],
          ["Foreign amount", "SEK 45,200.00"],
          ["USD debited", "$4,308.52"],
        ],
      },
      "INV-0921": {
        title: "Supplier invoice INV-0921",
        source: "AP Ledger · Lindmark AB",
        meta: "Booked Nov 12 · Spot 0.093195",
        rows: [
          ["Invoice total", "SEK 45,200.00"],
          ["Booking FX rate", "0.093195 USD/SEK"],
          ["Booked USD", "$4,212.40"],
        ],
      },
      "rate on the bank advice": {
        title: "FX execution confirmation",
        source: "Cindral FX Desk",
        meta: "Executed Nov 26, 11:04 AM",
        rows: [
          ["Execution rate", "0.095321 USD/SEK"],
          ["Mid-market benchmark", "0.095290 USD/SEK"],
          ["FX variance vs booking", "+$96.12"],
        ],
      },
    },
    activity: [
      { text: "Compared the bank statement with INV-0921", time: "Nov 26" },
      { text: "Traced the difference to the exchange rate", time: "Nov 26" },
      { text: "Drafted entry JE-1865", time: "Nov 26" },
      { text: "Waiting for your approval", time: "Now" },
    ],
    quickQuestions: [
      {
        q: "Does the execution rate match mid-market?",
        a: "Yes. Cindral executed at 0.095321 vs. 0.095290 ECB mid-market (3 bps spread, well inside your 25 bps tolerance).",
      },
      {
        q: "Check remaining SEK exposure",
        a: "One open Lindmark invoice (INV-0948, SEK 18,400) is due Dec 14. Current unrealized variance is +$14.80.",
      },
    ],
  },
];

/** Already matched automatically today — clickable to inspect posted entries & evidence. */
export const BASE_DONE: Case[] = [
  {
    id: "payroll-nov",
    ref: "REC-4108",
    who: "November payroll",
    amount: "128,904.16",
    date: "Nov 27",
    account: "payroll",
    accountLabel: "Payroll ··9041",
    why: "Biweekly payroll register matched",
    summary: "Matched Orvane payroll register PR-1127 against the debit on Payroll ··9041 with zero variance.",
    action: "Posted",
    entryId: "JE-1858",
    entryTotal: "128,904.16",
    top: { label: "Payroll debit, Nov 27", amt: "$128,904.16" },
    parts: [
      {
        label: "Gross wages",
        amt: "106,420.00",
        w: 106420,
        detail: "38 salaried & hourly staff · Nov 14–27 period",
        meta: "Orvane register PR-1127",
        docKey: "payroll register",
      },
      {
        label: "Employer taxes & benefits",
        amt: "22,484.16",
        w: 22484.16,
        detail: "FICA, state withholding, and health plan contribution",
        meta: "Auto-split by department",
        docKey: "payroll register",
      },
    ],
    note: { text: "Register matches bank debit to the cent", status: "Auto-posted", tone: "ok" },
    entry: [
      { code: "6100", account: "Salaries & wages", side: "DR", amount: "106,420.00" },
      { code: "6120", account: "Payroll taxes & benefits", side: "DR", amount: "22,484.16" },
      { code: "1020", account: "Cash — Payroll", side: "CR", amount: "128,904.16" },
    ],
    evidence: [
      "Matched to {payroll register} PR-1127 from Orvane.",
      "Cleared on {Payroll ··9041} on Nov 27.",
    ],
    docs: {
      "payroll register": {
        title: "Payroll Register PR-1127",
        source: "Orvane Payroll Sync",
        meta: "Approved by HR · Nov 25",
        rows: [
          ["Employees paid", "38"],
          ["Gross wages", "$106,420.00"],
          ["Employer taxes & benefits", "$22,484.16"],
          ["Total debit", "$128,904.16"],
        ],
      },
      "Payroll ··9041": {
        title: "ACH settlement confirmation",
        source: "Cindral Bank · Payroll ··9041",
        meta: "Nov 27, 06:00 AM",
        rows: [
          ["Originator", "ORVANE PAYROLL FUNDING"],
          ["Amount debited", "$128,904.16"],
        ],
      },
    },
    activity: [
      { text: "Imported Orvane register PR-1127", time: "06:02" },
      { text: "Matched bank debit with $0.00 variance", time: "06:02" },
      { text: "Auto-posted entry JE-1858 under recurring rule", time: "06:03" },
    ],
    quickQuestions: [
      {
        q: "Compare to October payroll",
        a: "November cycle #2 is +$2,140.00 (+1.7%) vs. October due to one new engineering hire starting Nov 16.",
      },
    ],
    autoMatched: true,
  },
  {
    id: "lease-dec",
    ref: "REC-4105",
    who: "December lease",
    amount: "22,500.00",
    date: "Nov 28",
    account: "operating",
    accountLabel: "Operating ··4812",
    why: "Prepaid rent schedule matched",
    summary: "Wexmoor Properties rent ACH matched the active lease schedule and booked to prepaid rent for December.",
    action: "Posted",
    entryId: "JE-1857",
    entryTotal: "22,500.00",
    top: { label: "ACH debit, Nov 28", amt: "$22,500.00" },
    parts: [
      {
        label: "Indianapolis HQ lease",
        amt: "22,500.00",
        w: 1,
        detail: "Wexmoor Properties · Dec 2026 base rent",
        meta: "Schedule LS-04 · Auto-amortizes Dec 1",
        docKey: "lease schedule",
      },
    ],
    note: { text: "Matches active Wexmoor lease schedule", status: "Auto-posted", tone: "ok" },
    entry: [
      { code: "1310", account: "Prepaid rent", side: "DR", amount: "22,500.00" },
      { code: "1010", account: "Cash — Operating", side: "CR", amount: "22,500.00" },
    ],
    evidence: ["Matched to {lease schedule} LS-04 (Wexmoor Properties)."],
    docs: {
      "lease schedule": {
        title: "Commercial Lease LS-04",
        source: "Wexmoor Properties",
        meta: "Monthly base rent · Term through 2028",
        rows: [
          ["Premises", "Indianapolis HQ — Suite 400"],
          ["Monthly rent", "$22,500.00"],
          ["Recognition period", "Dec 1 – Dec 31"],
        ],
      },
    },
    activity: [
      { text: "Matched ACH debit to Wexmoor Properties lease LS-04", time: "07:15" },
      { text: "Posted JE-1857 to Prepaid rent", time: "07:15" },
    ],
    quickQuestions: [
      {
        q: "When does prepaid rent amortize?",
        a: "JE-1857 is scheduled to reverse automatically into 6300 Rent expense on Dec 1.",
      },
    ],
    autoMatched: true,
  },
  {
    id: "card-settlement",
    ref: "REC-4102",
    who: "Card settlement",
    amount: "9,417.83",
    date: "Nov 26",
    account: "cards",
    accountLabel: "Corporate cards ··4471",
    why: "Monthly card statement cleared",
    summary: "Cleared 41 settled corporate card charges against the November autopay sweep.",
    action: "Posted",
    entryId: "JE-1855",
    entryTotal: "9,417.83",
    top: { label: "Autopay sweep, Nov 26", amt: "$9,417.83" },
    parts: [
      {
        label: "41 cleared charges",
        amt: "9,417.83",
        w: 1,
        detail: "Software, travel, and office spend across 6 cards",
        meta: "40 receipts verified · 1 pending (EXC-0143)",
        docKey: "statement summary",
      },
    ],
    note: { text: "Autopay matches card subledger", status: "Auto-posted", tone: "ok" },
    entry: [
      { code: "2110", account: "Corporate cards payable", side: "DR", amount: "9,417.83" },
      { code: "1010", account: "Cash — Operating", side: "CR", amount: "9,417.83" },
    ],
    evidence: ["Verified against {statement summary} from Cindral Bank."],
    docs: {
      "statement summary": {
        title: "Card Statement — Nov cycle",
        source: "Cindral Corporate Cards",
        meta: "41 settled transactions",
        rows: [
          ["Software & cloud", "$5,820.10"],
          ["Travel & lodging", "$2,412.40"],
          ["Supplies & misc", "$1,185.33"],
          ["Statement sweep", "$9,417.83"],
        ],
      },
    },
    activity: [
      { text: "Reconciled 41 card transactions to subledger", time: "Nov 26" },
      { text: "Posted JE-1855 for autopay sweep", time: "Nov 26" },
    ],
    quickQuestions: [
      {
        q: "Are any receipts still missing?",
        a: "40 of 41 transactions have verified receipts. Only Fieldstone Travel ($318.40, EXC-0143) is awaiting upload.",
      },
    ],
    autoMatched: true,
  },
  {
    id: "insurance-nov",
    ref: "REC-4099",
    who: "Insurance premium",
    amount: "3,150.00",
    date: "Nov 25",
    account: "operating",
    accountLabel: "Operating ··4812",
    why: "Commercial policy renewal",
    summary: "Matched monthly general liability installment from Amberlock Insurance.",
    action: "Posted",
    entryId: "JE-1852",
    entryTotal: "3,150.00",
    top: { label: "ACH debit, Nov 25", amt: "$3,150.00" },
    parts: [
      {
        label: "Policy AL-20419",
        amt: "3,150.00",
        w: 1,
        detail: "Amberlock Insurance · Commercial property & liability",
        meta: "Installment 11 of 12",
        docKey: "policy notice",
      },
    ],
    note: { text: "Matches policy installment schedule", status: "Auto-posted", tone: "ok" },
    entry: [
      { code: "6510", account: "Commercial insurance", side: "DR", amount: "3,150.00" },
      { code: "1010", account: "Cash — Operating", side: "CR", amount: "3,150.00" },
    ],
    evidence: ["Matched to {policy notice} AL-20419 from Amberlock Insurance."],
    docs: {
      "policy notice": {
        title: "Policy AL-20419 — Monthly installment",
        source: "Amberlock Insurance",
        meta: "Coverage: General liability & property",
        rows: [
          ["Installment", "11 of 12 (Nov)"],
          ["Amount", "$3,150.00"],
          ["Next renewal", "Jan 1"],
        ],
      },
    },
    activity: [
      { text: "Matched recurring debit to Amberlock policy AL-20419", time: "Nov 25" },
      { text: "Auto-posted JE-1852", time: "Nov 25" },
    ],
    quickQuestions: [
      {
        q: "When does this policy renew?",
        a: "Policy AL-20419 renews Jan 1. Unfino has a reminder set for Dec 15 to verify the renewal quote.",
      },
    ],
    autoMatched: true,
  },
];

export const CLOSE_TASKS: CloseTask[] = [
  {
    id: "bank-feeds",
    title: "Sync bank & corporate card feeds",
    owner: "Unfino",
    detail: "Operating ··4812, Payroll ··9041, and Corporate cards ··4471 synced through Nov 30.",
    defaultDone: true,
  },
  {
    id: "payroll-tie",
    title: "Tie out November payroll register",
    owner: "Unfino",
    detail: "Matched Orvane PR-1127 ($128,904.16) to cash with $0.00 variance.",
    defaultDone: true,
  },
  {
    id: "prepaids",
    title: "Post prepaid rent & insurance schedules",
    owner: "Unfino",
    detail: "Wexmoor Properties ($22,500.00) and Amberlock ($3,150.00) posted.",
    defaultDone: true,
  },
  {
    id: "exceptions",
    title: "Resolve open review exceptions",
    owner: "You",
    detail: "Approve or hold items flagged in the Review queue.",
    linkedToQueue: true,
    defaultDone: false,
  },
  {
    id: "fx-reval",
    title: "Review realized FX variance",
    owner: "Controller",
    detail: "Confirm realized foreign exchange entries before lock.",
    defaultDone: false,
  },
  {
    id: "lock-period",
    title: "Lock November accounting period",
    owner: "Controller",
    detail: "Freeze general ledger after final sign-off.",
    defaultDone: false,
  },
];
