/*
 * Client receipts (admin-only, nothing stored on the server).
 * The issuer is always the studio (brand + contact from Site settings);
 * the rest is typed in by the owner and kept as a draft in this browser.
 */

export type TReceiptCurrency = "USD" | "BDT" | "EUR" | "GBP";

export const RECEIPT_CURRENCIES: TReceiptCurrency[] = ["USD", "BDT", "EUR", "GBP"];

export type TPaymentType = "" | "visa" | "mastercard" | "amex" | "bkash" | "nagad" | "bank" | "paypal" | "cash" | "other";

export const PAYMENT_TYPES: { value: TPaymentType; label: string; card?: boolean }[] = [
  { value: "", label: "Not shown" },
  { value: "visa", label: "Visa", card: true },
  { value: "mastercard", label: "Mastercard", card: true },
  { value: "amex", label: "American Express", card: true },
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" },
  { value: "bank", label: "Bank transfer" },
  { value: "paypal", label: "PayPal" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

// Short mark shown on the receipt (card brands as their wordmark text)
export const PAYMENT_MARK: Record<Exclude<TPaymentType, "">, string> = {
  visa: "VISA",
  mastercard: "Mastercard",
  amex: "AMEX",
  bkash: "bKash",
  nagad: "Nagad",
  bank: "Bank transfer",
  paypal: "PayPal",
  cash: "Cash",
  other: "",
};

export const isCardPayment = (type: TPaymentType) => !!PAYMENT_TYPES.find((item) => item.value === type)?.card;

export interface IReceiptItem {
  id: string;
  name: string;
  detail: string;
  qty: number;
  unitPrice: number;
}

export interface IReceiptDraft {
  receiptNumber: string;
  paidOn: string;
  // How the client paid; detail = card last 4 digits, account or reference
  paymentType: TPaymentType;
  paymentDetail: string;
  period: string;
  currency: TReceiptCurrency;
  billedToName: string;
  billedToCompany: string;
  billedToEmail: string;
  items: IReceiptItem[];
  taxEnabled: boolean;
  taxLabel: string;
  taxRate: number;
}

export const RECEIPT_DRAFT_KEY = "shds-receipt-draft";

export const newItemId = () => Math.random().toString(36).slice(2, 10);

const pad = (value: number, size: number) => String(value).padStart(size, "0");

export const formatReceiptDate = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export const newReceiptNumber = (date = new Date()) =>
  `SH-${date.getFullYear()}-${pad(Math.floor(Math.random() * 10000), 4)}`;

// Default "Billed to" (owner request); can be changed per receipt by double-click
export const DEFAULT_BILLED_TO = {
  billedToName: "Sayedul Hoque",
  billedToCompany: "SH",
  billedToEmail: "sayedulhoque3544@gmail.com",
};

export const blankItem = (): IReceiptItem => ({ id: newItemId(), name: "", detail: "", qty: 1, unitPrice: 0 });

// New draft: default "Billed to", today's date and a fresh number; no prices
export const blankReceipt = (): IReceiptDraft => ({
  receiptNumber: newReceiptNumber(),
  paidOn: formatReceiptDate(new Date()),
  paymentType: "",
  paymentDetail: "",
  period: "",
  currency: "USD",
  ...DEFAULT_BILLED_TO,
  items: [blankItem()],
  taxEnabled: false,
  taxLabel: "VAT",
  taxRate: 0,
});

export const loadReceiptDraft = (): IReceiptDraft => {
  if (typeof window === "undefined") return blankReceipt();
  try {
    const saved = JSON.parse(window.localStorage.getItem(RECEIPT_DRAFT_KEY) || "null");
    if (saved && Array.isArray(saved.items)) {
      // Older drafts stored the payment method as free text
      const { paymentMethod, ...rest } = saved as IReceiptDraft & { paymentMethod?: string };
      const migrated = paymentMethod && !rest.paymentType ? { paymentType: "other" as const, paymentDetail: paymentMethod } : {};
      // Drafts saved before the defaults existed get them when "Billed to" is empty
      const billedEmpty = !rest.billedToName && !rest.billedToCompany && !rest.billedToEmail;
      return { ...blankReceipt(), ...rest, ...migrated, ...(billedEmpty ? DEFAULT_BILLED_TO : {}) };
    }
  } catch {
    // Corrupt draft: start fresh
  }
  return blankReceipt();
};

// Payment settings carry over to the next new receipt
export const newReceiptFrom = (previous: IReceiptDraft): IReceiptDraft => ({
  ...blankReceipt(),
  currency: previous.currency,
  paymentType: previous.paymentType,
  paymentDetail: previous.paymentDetail,
  taxEnabled: previous.taxEnabled,
  taxLabel: previous.taxLabel,
  taxRate: previous.taxRate,
});

export const saveReceiptDraft = (draft: IReceiptDraft) => {
  try {
    window.localStorage.setItem(RECEIPT_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: the draft just isn't remembered
  }
};

const round = (value: number) => Math.round(value * 100) / 100;

export const lineAmount = (item: IReceiptItem) => round(item.qty * item.unitPrice);

export const receiptTotals = (draft: IReceiptDraft) => {
  const subtotal = round(draft.items.reduce((sum, item) => sum + lineAmount(item), 0));
  const tax = draft.taxEnabled ? round((subtotal * draft.taxRate) / 100) : 0;
  return { subtotal, tax, total: round(subtotal + tax) };
};

export const formatReceiptMoney = (amount: number, currency: TReceiptCurrency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(amount);

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);

/**
 * Prints the on-screen receipt (same markup and site styles) from a hidden
 * iframe, so the browser's "Save as PDF" produces the file. Elements marked
 * `data-print-hide` (edit buttons, hints) are left out.
 */
export async function printReceipt(node: HTMLElement, title: string) {
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((element) => element.outerHTML)
    .join("\n");
  const html = document.documentElement;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  iframe.srcdoc = `<!DOCTYPE html>
<html lang="en" class="${escapeHtml(html.className)}" style="${escapeHtml(html.getAttribute("style") || "")}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<base href="${escapeHtml(window.location.origin)}/" />
${styles}
<style>
  @page { size: A4; margin: 14mm; }
  html, body { background: white !important; margin: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  [data-print-hide] { display: none !important; }
  [data-receipt-root] { background: transparent !important; padding: 0 !important; margin: 0 auto !important; box-shadow: none !important; }
  [data-receipt-card] { break-inside: avoid; }
</style>
</head>
<body class="${escapeHtml(document.body.className)}">${node.outerHTML}</body>
</html>`;

  await new Promise<void>((resolve) => {
    iframe.onload = () => resolve();
    document.body.appendChild(iframe);
  });

  const frameWindow = iframe.contentWindow;
  const frameDocument = iframe.contentDocument;
  if (!frameWindow || !frameDocument) {
    iframe.remove();
    throw new Error("The print preview could not be opened.");
  }

  // Wait for fonts and the logo so the PDF isn't missing them
  await Promise.race([
    Promise.all([
      frameDocument.fonts?.ready,
      ...Array.from(frameDocument.images).map((image) =>
        image.complete
          ? null
          : new Promise((done) => {
              image.addEventListener("load", done);
              image.addEventListener("error", done);
            }),
      ),
    ]),
    new Promise((done) => setTimeout(done, 4000)),
  ]);

  // Chrome names the saved PDF after the page title
  const previousTitle = document.title;
  document.title = title;
  frameWindow.focus();
  frameWindow.print();
  document.title = previousTitle;
  setTimeout(() => iframe.remove(), 1000);
}
