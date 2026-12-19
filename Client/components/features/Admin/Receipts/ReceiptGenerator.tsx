"use client";

import { App, Button, Input, Select, Switch } from "antd";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LuDownload, LuPencil, LuPlus, LuRotateCcw, LuX } from "react-icons/lu";
import { Logo } from "@/components/brand/Logo";
import AdminHooks from "@/features/Admin/hooks/admin.hooks";
import {
  blankItem,
  formatReceiptMoney,
  isCardPayment,
  newReceiptFrom,
  PAYMENT_MARK,
  PAYMENT_TYPES,
  type IReceiptDraft,
  type IReceiptItem,
  lineAmount,
  loadReceiptDraft,
  printReceipt,
  RECEIPT_CURRENCIES,
  receiptTotals,
  saveReceiptDraft,
  type TPaymentType,
  type TReceiptCurrency,
} from "@/lib/receipts";
import { errorToast } from "@/utils/toast";
import PageHeader from "../PageHeader";
import { EditableNumber, EditableText } from "./EditableText";

/*
 * Receipt generator for the studio's own clients. The issuer (logo, name,
 * contact) comes from Site settings and is not editable here; everything
 * else is edited in place by double-clicking. "Download receipt" prints the
 * same layout to PDF.
 */

function ReceiptIllustration() {
  // Decorative paper icon, like a printed slip
  return (
    <div aria-hidden className="hidden w-16 shrink-0 rounded-md border border-paper-200 bg-paper-50 p-2.5 shadow-sm sm:block">
      <div className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-paper-300" />
        <span className="h-1 w-5 rounded-full bg-paper-300" />
      </div>
      <div className="mt-2.5 space-y-1.5">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex gap-1.5">
            <span className="h-1 w-2 rounded-full bg-paper-300" />
            <span className="h-1 w-6 rounded-full bg-paper-300" />
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1">
        <span className="block h-1 w-full rounded-full bg-paper-200" />
        <span className="block h-1 w-3/4 rounded-full bg-paper-200" />
      </div>
    </div>
  );
}

function Row({ label, value, strong, muted }: { label: React.ReactNode; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-3.5 text-[0.92rem] ${
        muted ? "text-stone-500" : "text-ink-950"
      } ${strong ? "font-semibold" : ""}`}
    >
      <span className="min-w-0">{label}</span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

export default function ReceiptGenerator() {
  const { modal } = App.useApp();
  const settings = AdminHooks.useSettings();
  const [receipt, setReceipt] = useState<IReceiptDraft>(loadReceiptDraft);
  const [printing, setPrinting] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => saveReceiptDraft(receipt), [receipt]);

  const brand = settings.data?.brand || {};
  const contact = settings.data?.contact || {};
  const brandName: string = brand.name || "SH Digital Studio";
  const money = (amount: number) => formatReceiptMoney(amount, receipt.currency);
  const { subtotal, tax, total } = receiptTotals(receipt);

  const set = <K extends keyof IReceiptDraft>(key: K, value: IReceiptDraft[K]) =>
    setReceipt((current) => ({ ...current, [key]: value }));

  const setItem = (id: string, patch: Partial<IReceiptItem>) =>
    setReceipt((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));

  const removeItem = (id: string) =>
    setReceipt((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }));

  const addItem = () => setReceipt((current) => ({ ...current, items: [...current.items, blankItem()] }));

  const reset = () =>
    modal.confirm({
      title: "Start a new receipt?",
      content: "The current receipt will be cleared. Currency, payment method and tax settings are kept.",
      okText: "Yes, start new",
      cancelText: "No",
      onOk: () => setReceipt(newReceiptFrom(receipt)),
    });

  const download = async () => {
    if (!receiptRef.current) return;
    setPrinting(true);
    try {
      await printReceipt(receiptRef.current, `Receipt ${receipt.receiptNumber}`);
    } catch (error) {
      errorToast({ error });
    } finally {
      setPrinting(false);
    }
  };

  const cardPayment = isCardPayment(receipt.paymentType);
  const paymentMark = receipt.paymentType ? PAYMENT_MARK[receipt.paymentType] : "";

  const issuerContact = [contact.email, contact.phone, contact.location].filter(Boolean) as string[];

  return (
    <>
      <PageHeader
        title="Receipts"
        description="Make a receipt for a client. Double-click any value on the receipt to edit it; use the toolbar for items, payment and branding. The draft is kept in this browser only."
        actions={
          <>
            <Button icon={<LuRotateCcw aria-hidden />} onClick={reset}>
              New receipt
            </Button>
            <Button type="primary" icon={<LuDownload aria-hidden />} loading={printing} onClick={download}>
              Download PDF
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-stone-600">
        <Button icon={<LuPlus aria-hidden />} onClick={addItem}>
          Add item
        </Button>
        <Link href="/admin/settings?tab=branding">
          <Button icon={<LuPencil aria-hidden />}>Change name or logo</Button>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span id="receipt-payment-label">Payment</span>
          <Select<TPaymentType>
            value={receipt.paymentType}
            onChange={(value) => set("paymentType", value)}
            options={PAYMENT_TYPES.map(({ value, label }) => ({ value, label }))}
            className="w-44"
            aria-labelledby="receipt-payment-label"
          />
          {receipt.paymentType && receipt.paymentType !== "cash" && (
            <Input
              value={receipt.paymentDetail}
              onChange={(event) =>
                set("paymentDetail", cardPayment ? event.target.value.replace(/\D/g, "").slice(0, 4) : event.target.value)
              }
              placeholder={cardPayment ? "Last 4 digits" : receipt.paymentType === "other" ? "Method" : "Account / reference (optional)"}
              inputMode={cardPayment ? "numeric" : undefined}
              aria-label={cardPayment ? "Card last 4 digits" : "Payment detail"}
              className={cardPayment ? "w-32!" : "w-56!"}
            />
          )}
        </div>
        <label className="flex items-center gap-2">
          Currency
          <Select<TReceiptCurrency>
            value={receipt.currency}
            onChange={(value) => set("currency", value)}
            options={RECEIPT_CURRENCIES.map((code) => ({ value: code, label: code }))}
            className="w-24"
            aria-label="Currency"
          />
        </label>
        <label className="flex items-center gap-2">
          <Switch size="small" checked={receipt.taxEnabled} onChange={(value) => set("taxEnabled", value)} />
          Add tax / VAT line
        </label>
      </div>

      <div
        ref={receiptRef}
        data-receipt-root
        className="mx-auto w-full max-w-[620px] rounded-3xl bg-paper-100 p-3 font-sans text-ink-950 sm:p-6"
      >
        {/* Issuer */}
        <div className="mb-5 px-1">
          <Logo name={brandName} logoUrl={brand.logoUrl || undefined} size="sm" tone="dark" />
        </div>

        {/* Summary card */}
        <section data-receipt-card className="rounded-2xl border border-paper-300 bg-paper-50 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="text-[0.88rem] text-stone-600">Receipt from {brandName}</p>
              <p className="mt-1 font-display text-[2.4rem] font-semibold leading-tight tracking-[-0.03em] tabular-nums">
                {money(total)}
              </p>
              <p className="mt-1 text-[0.88rem] text-stone-600">
                Paid on{" "}
                <EditableText value={receipt.paidOn} onChange={(value) => set("paidOn", value)} label="Paid on date" placeholder="date" />
                {(paymentMark || receipt.paymentDetail) && receipt.paymentType && (
                  <>
                    {" with "}
                    {paymentMark && (
                      <span
                        className={
                          receipt.paymentType === "visa"
                            ? "font-display text-[0.95rem] font-extrabold italic tracking-[-0.02em] text-ink-800"
                            : "font-semibold text-ink-800"
                        }
                      >
                        {paymentMark}
                      </span>
                    )}
                    {receipt.paymentDetail && receipt.paymentType !== "cash" && (
                      <>
                        {paymentMark && (cardPayment ? " - " : " · ")}
                        {receipt.paymentDetail}
                      </>
                    )}
                  </>
                )}
              </p>
            </div>
            <ReceiptIllustration />
          </div>
        </section>

        {/* Details card */}
        <section data-receipt-card className="mt-4 overflow-hidden rounded-2xl border border-paper-300 bg-paper-50">
          <div className="p-6 sm:p-8">
            <h2 className="text-[1.05rem] font-medium">
              Receipt #
              <EditableText value={receipt.receiptNumber} onChange={(value) => set("receiptNumber", value)} label="Receipt number" />
            </h2>

            {/* Billed to */}
            <div className="mt-5 text-[0.88rem]">
              <p className="text-[0.75rem] font-medium uppercase tracking-[0.08em] text-stone-500">Billed to</p>
              <p className="mt-1.5 font-medium">
                <EditableText value={receipt.billedToName} onChange={(value) => set("billedToName", value)} label="Client name" placeholder="Client name" />
              </p>
              <p className="text-stone-600">
                <EditableText
                  value={receipt.billedToCompany}
                  onChange={(value) => set("billedToCompany", value)}
                  label="Client company"
                  placeholder="Company (optional)"
                />
              </p>
              <p className="text-stone-600">
                <EditableText value={receipt.billedToEmail} onChange={(value) => set("billedToEmail", value)} label="Client e-mail" placeholder="E-mail (optional)" />
              </p>
            </div>

            <p className="mt-6 text-[0.85rem] font-medium text-stone-600">
              <EditableText value={receipt.period} onChange={(value) => set("period", value)} label="Service period" placeholder="Service period, e.g. Dec 10, 2026 – Jan 10, 2027" />
            </p>

            {/* Line items */}
            <div className="mt-2">
              {receipt.items.map((item) => (
                <div key={item.id} className="group relative flex items-start justify-between gap-4 py-2.5">
                  <div className="min-w-0 text-[0.92rem]">
                    <p className="font-medium">
                      <EditableText value={item.name} onChange={(value) => setItem(item.id, { name: value })} label="Item name" placeholder="Item name" />
                    </p>
                    <p className="text-[0.8rem] text-stone-500">
                      <EditableText value={item.detail} onChange={(value) => setItem(item.id, { detail: value })} label="Item details" placeholder="Details (optional)" />
                    </p>
                    <p className="mt-0.5 text-[0.8rem] text-stone-500 tabular-nums">
                      Qty <EditableNumber value={item.qty} onChange={(value) => setItem(item.id, { qty: value })} label="Quantity" />
                      {" × "}
                      <EditableNumber
                        value={item.unitPrice}
                        display={money(item.unitPrice)}
                        onChange={(value) => setItem(item.id, { unitPrice: value })}
                        label="Unit price"
                      />
                    </p>
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    <span className="text-[0.92rem] font-semibold tabular-nums">{money(lineAmount(item))}</span>
                    {receipt.items.length > 1 && (
                      <button
                        type="button"
                        data-print-hide
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name || "item"}`}
                        className="-mr-1 rounded p-1 text-ink-300 opacity-0 transition hover:bg-paper-200 hover:text-error group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ink-900 [@media(hover:none)]:opacity-100"
                      >
                        <LuX aria-hidden className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-3">
              <Row label="Subtotal" value={money(subtotal)} strong />
              {receipt.taxEnabled && (
                <>
                  <div className="border-t border-paper-300" />
                  <Row label="Total excluding tax" value={money(subtotal)} strong />
                  <Row
                    muted
                    label={
                      <>
                        <EditableText value={receipt.taxLabel} onChange={(value) => set("taxLabel", value)} label="Tax label" placeholder="Tax" />{" "}
                        (<EditableNumber value={receipt.taxRate} onChange={(value) => set("taxRate", value)} label="Tax rate percent" />
                        %)
                      </>
                    }
                    value={money(tax)}
                  />
                </>
              )}
              <div className="border-t-2 border-paper-300" />
              <Row label="Total" value={money(total)} strong />
              <div className="border-t-2 border-paper-300" />
              <Row label="Amount paid" value={money(total)} strong />
            </div>

            {issuerContact.length > 0 && (
              <p className="mt-6 text-[0.8rem] text-stone-500">
                Questions about this receipt? Contact {brandName}: {issuerContact.join(" · ")}
              </p>
            )}
          </div>

          <div data-print-hide className="border-t border-paper-300 px-6 py-4 text-center sm:px-8">
            <button
              type="button"
              onClick={download}
              disabled={printing}
              className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-[0.9rem] font-medium text-stone-600 transition-colors hover:bg-paper-200 hover:text-ink-950 focus-visible:outline-2 focus-visible:outline-ink-900 disabled:opacity-60"
            >
              <LuDownload aria-hidden className="size-4" /> Download receipt
            </button>
          </div>
        </section>
      </div>

      <p className="mx-auto mt-4 max-w-[620px] text-center text-[0.8rem] text-stone-500">
        Download opens the print dialog: choose <strong>Save as PDF</strong> as the destination.
      </p>
    </>
  );
}
