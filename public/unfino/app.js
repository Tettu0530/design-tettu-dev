/* Unfino product screen: pick an exception, review the entry, approve it.
   All data below is made up. */
(function () {
  "use strict";

  var CASES = [
    {
      id: "halden", who: "Halden Supply", amount: "41,267.50", why: "One wire, three invoices",
      summary: "Halden Supply paid three invoices together, and the bank kept $25.00 as a wire fee.",
      action: "Approve entry",
      top: { label: "Wire received, Nov 28", amt: "$41,267.50" },
      parts: [
        { label: "INV-1042", amt: "18,400.00", w: 18400 },
        { label: "INV-1047", amt: "14,250.00", w: 14250 },
        { label: "INV-1051", amt: "8,642.50", w: 8642.5 }
      ],
      note: { text: "Invoices 41,292.50, less wire fee 25.00", status: "Balanced", tone: "ok" },
      entry: [
        ["Debit Cash", "41,267.50"],
        ["Debit Bank fees", "25.00"],
        ["Credit Accounts receivable", "41,292.50"]
      ],
      evidence: [
        "No single invoice matched the wire.",
        "The {remittance email} lists all three invoices.",
        "The {bank advice} shows the $25.00 fee."
      ]
    },
    {
      id: "norwick", who: "Norwick Freight", amount: "2,180.00", why: "Possible duplicate bill",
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
        "No credit note was found."
      ]
    },
    {
      id: "card", who: "Card ending 4471", amount: "318.40", why: "Receipt is missing",
      summary: "A card charge at Fieldstone Travel has no receipt. Unfino asked the cardholder and booked the charge as pending.",
      action: "Post as pending",
      top: { label: "Card charge, Nov 21", amt: "$318.40" },
      parts: [{ label: "Receipt", amt: "Missing", w: 1, kind: "missing" }],
      note: { text: "Cardholder asked on Nov 22, no reply yet", status: "Waiting", tone: "warn" },
      entry: [
        ["Debit Travel", "318.40"],
        ["Credit Cards payable", "318.40"]
      ],
      evidence: [
        "The {card statement} shows Fieldstone Travel on Nov 21.",
        "No receipt was found in {email or expense uploads}.",
        "The charge fits the cardholder’s {travel policy}."
      ]
    },
    {
      id: "lindmark", who: "Lindmark AB", amount: "96.12", why: "Exchange rate difference",
      summary: "The payment to Lindmark AB cost $96.12 more than the invoice was booked at, because the exchange rate moved.",
      action: "Approve entry",
      top: { label: "Cash paid, Nov 26", amt: "$4,308.52" },
      parts: [
        { label: "INV-0921, as booked", amt: "4,212.40", w: 4212.4 },
        { label: "Rate difference", amt: "96.12", w: 96.12, kind: "diff" }
      ],
      note: { text: "Booked 4,212.40, paid 4,308.52", status: "Balanced", tone: "ok" },
      entry: [
        ["Debit Accounts payable", "4,212.40"],
        ["Debit Exchange loss", "96.12"],
        ["Credit Cash", "4,308.52"]
      ],
      evidence: [
        "The {bank statement} shows 4,308.52 leaving on Nov 26.",
        "Invoice {INV-0921} was booked at 4,212.40 on Nov 12.",
        "The difference matches the {rate on the bank advice}."
      ]
    }
  ];

  var demoBtn = document.getElementById("demo-btn");
  var demoNote = document.getElementById("demo-note");
  if (demoBtn && demoNote) {
    demoBtn.addEventListener("click", function () {
      demoNote.textContent = "Unfino is a fictional product, so there is nothing to book. Thanks for looking.";
    });
  }

  var queueEl = document.getElementById("queue");
  var doneEl = document.getElementById("done");
  var detailEl = document.getElementById("detail");
  var countEl = document.getElementById("review-count");
  var statusEl = document.getElementById("status");
  if (!queueEl || !doneEl || !detailEl) return;

  var resolved = [];
  var selected = CASES[0].id;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function find(id) { return CASES.filter(function (c) { return c.id === id; })[0]; }
  function pending() { return CASES.filter(function (c) { return resolved.indexOf(c.id) === -1; }); }
  function withRefs(s) { return esc(s).replace(/\{([^}]+)\}/g, '<span class="ref">$1</span>'); }

  function renderQueue() {
    var open = pending();
    queueEl.innerHTML = open.length
      ? open.map(function (c) {
          return '<li><button class="q-item" type="button" data-case="' + c.id + '"' +
            (c.id === selected ? ' aria-current="true"' : "") + ">" +
            '<span class="row"><span class="who">' + esc(c.who) + "</span><span>" + c.amount + "</span></span>" +
            '<span class="why">' + esc(c.why) + "</span></button></li>";
        }).join("")
      : '<li class="q-empty">Nothing needs your decision.</li>';
    if (countEl) countEl.textContent = String(open.length);
  }

  function renderDone() {
    var base = [
      ["November payroll", "128,904.16"], ["December lease", "22,500.00"],
      ["Card settlement", "9,417.83"], ["Insurance premium", "3,150.00"]
    ];
    var added = resolved.slice().reverse().map(function (id) {
      var c = find(id);
      return [c.who, c.amount];
    });
    doneEl.innerHTML = added.concat(base).map(function (r) {
      return '<li class="q-done"><span>' + esc(r[0]) + "</span><span>" + r[1] + "</span></li>";
    }).join("");
  }

  function renderDetail() {
    var c = find(selected);
    if (!c) {
      detailEl.innerHTML =
        '<div class="app-clear"><h2 class="d-title">The queue is clear</h2>' +
        "<p>Every exception has a decision. Unfino keeps matching as new transactions arrive.</p>" +
        '<button class="btn btn-quiet" type="button" data-reset>Replay the demo</button></div>';
      return;
    }
    var parts = c.parts.map(function (p) {
      return '<div class="flow-part' + (p.kind ? " " + p.kind : "") + '" style="flex: ' + p.w + ' 1 0">' +
        '<span class="lab">' + esc(p.label) + '</span><span class="amt">' + esc(p.amt) + "</span></div>";
    }).join("");
    var entry = c.entry.length
      ? c.entry.map(function (r) {
          return '<div class="line"><span>' + esc(r[0]) + "</span><span>" + r[1] + "</span></div>";
        }).join("")
      : '<div class="dim">' + esc(c.noEntry) + "</div>";
    var evidence = c.evidence.map(function (e) { return '<div class="dim">' + withRefs(e) + "</div>"; }).join("");

    detailEl.innerHTML =
      '<div class="d-head"><div><h2 class="d-title">' + esc(c.why) + "</h2>" +
      '<p class="d-sum">' + esc(c.summary) + "</p></div>" +
      '<button class="btn btn-accent" type="button" data-approve>' + esc(c.action) + "</button></div>" +
      '<div class="flow"><div class="flow-top"><span>' + esc(c.top.label) + '</span><span class="amt">' + esc(c.top.amt) + "</span></div>" +
      '<div class="flow-parts">' + parts + "</div>" +
      '<p class="flow-note"><span>' + esc(c.note.text) + '</span><span class="' + c.note.tone + '">' + esc(c.note.status) + "</span></p></div>" +
      '<div class="d-grid"><div class="d-col"><h3>Proposed entry</h3>' + entry + "</div>" +
      '<div class="d-col"><h3>Evidence</h3>' + evidence + "</div></div>";
  }

  function announce(msg) { if (statusEl) statusEl.textContent = msg; }

  function select(id) {
    selected = id;
    renderQueue();
    renderDetail();
    var c = find(id);
    if (c) announce("Showing " + c.who + ": " + c.why);
  }

  function approve() {
    var c = find(selected);
    if (!c) return;
    resolved.push(c.id);
    var next = pending()[0];
    selected = next ? next.id : null;
    renderQueue();
    renderDone();
    renderDetail();
    announce(c.who + " approved. " + (next ? pending().length + " left." : "The queue is clear."));
    var target = next ? queueEl.querySelector('[aria-current="true"]') : detailEl.querySelector("[data-reset]");
    if (target) target.focus({ preventScroll: true });
  }

  function reset() {
    resolved = [];
    select(CASES[0].id);
    renderDone();
    var first = queueEl.querySelector('[aria-current="true"]');
    if (first) first.focus({ preventScroll: true });
  }

  document.getElementById("app").addEventListener("click", function (e) {
    var item = e.target.closest("[data-case]");
    if (item) { select(item.getAttribute("data-case")); item.focus({ preventScroll: true }); return; }
    if (e.target.closest("[data-approve]")) { approve(); return; }
    if (e.target.closest("[data-reset]")) { reset(); }
  });
})();
