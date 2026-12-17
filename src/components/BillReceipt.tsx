import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { BillItem, BillSaleData, BillStoreInfo } from "../utils/billReceipt";
import CreditSlipSheet, { type CreditSlipData } from "./CreditSlipSheet";

// ======================================================
// TYPES
// ======================================================

interface BillReceiptProps {
  saleData: BillSaleData;
  items: BillItem[];
  cashierName: string;
  storeInfo: BillStoreInfo;
  /** Fire window.print() once the sheet is mounted. */
  autoPrint?: boolean;
  /** Also print a second, identical bill with every amount left blank. */
  giftCopy?: boolean;
  /** Print only the gift sheet (amounts left blank), with no normal bill. */
  giftOnly?: boolean;
  /** Called after the print dialog closes so the caller can unmount. */
  onClose?: () => void;
  /* Refund credit slip: printed as a second page of the same print job. */
  creditSlip?: CreditSlipData | null;
}

// ======================================================
// POLICY
// ======================================================

const POLICY_NOTES = [
  "Items may be exchanged subject to Artisan policies within 10 days.",
  "An item may be exchanged only once.",
  "A product price tag and billing invoice may be required to exchange.",
  "The product should be in fresh condition.",
  "Jewellery, beauty items, leather items, blazers, undergarments & accessories items cannot be exchanged or refunded.",
  "10% VAT on Artisan & Arvessa products.",
  "7.5% VAT on all other items.",
];

// ======================================================
// HELPERS
// ======================================================

const money = (value: number): string => (Number(value) || 0).toFixed(2);

// ======================================================
// PRINT RULES
// ======================================================

/*
 * The bill is rendered off-screen: it is display:none on screen (no extra
 * preview modal) and only becomes visible to the printer inside @media print.
 */
const PRINT_STYLES = `
#bill-print-root {
  display: none;
}

@media print {
  body {
    background: #ffffff !important;
  }

  /* Hide every element outside the bill (buttons, nav, other modals). */
  body * {
    visibility: hidden;
  }

  #bill-print-root,
  #bill-print-root * {
    visibility: visible;
  }

  #bill-print-root {
    display: block !important;
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    margin: 0;
    padding: 0;
    font-size: 11px;
    line-height: 1.35;
  }

  .no-print {
    display: none !important;
  }

  #bill-print-root .bill-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  #bill-print-root .bill-hr {
    border-color: #000 !important;
  }

  /* Gift copy goes on its own page. */
  #bill-print-root .bill-page-break {
    display: block !important;
    page-break-after: always;
    break-after: page;
    height: 0;
  }

  /* Refund credit slip is printed full width on its own page. */
  #bill-print-root .bill-slip-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  #bill-print-root .bill-slip-hr {
    border-color: #000 !important;
  }

  @page {
    margin: 5mm;
  }
}
`;

// ======================================================
// SUMMARY ROW
// ======================================================

function SummaryRow({
  label,
  value,
  strong = false,
  hideValue = false,
  alwaysShow = false,
}: {
  label: string;
  value: number;
  strong?: boolean;
  /* Gift copy: the label stays, the amount is left blank. */
  hideValue?: boolean;
  /* Keep the row on the bill even when its amount is 0. */
  alwaysShow?: boolean;
}) {
  /* A zero row is left off the printed bill entirely, except for rows that
     are always printed (Change). */
  if (!alwaysShow && (Number(value) || 0) === 0) {
    return null;
  }

  return (
    <div
      className={`flex items-baseline justify-between gap-2 ${
        strong ? "font-bold" : "font-normal"
      }`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{hideValue ? "" : money(value)}</span>
    </div>
  );
}

// ======================================================
// PRINT LIFECYCLE
// ======================================================

/* Fire window.print() once the sheet has painted, and call onClose when the
   dialog closes (or after a safety timeout). */
function usePrintLifecycle(autoPrint: boolean, onClose?: () => void) {
  useEffect(() => {
    if (!autoPrint) return;

    const timeoutId = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timeoutId);
  }, [autoPrint]);

  useEffect(() => {
    const handleAfterPrint = () => onClose?.();

    window.addEventListener("afterprint", handleAfterPrint);

    /* Safety net for browsers/environments that never fire afterprint. */
    const fallbackId = window.setTimeout(() => onClose?.(), 15000);

    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      window.clearTimeout(fallbackId);
    };
  }, [onClose]);
}

// ======================================================
// BILL RECEIPT
// ======================================================

export default function BillReceipt({
  saleData,
  items,
  cashierName,
  storeInfo,
  autoPrint = false,
  giftCopy = false,
  giftOnly = false,
  onClose,
  creditSlip = null,
}: BillReceiptProps) {
  /* Auto-print once painted; unmount once the print dialog closes. */
  usePrintLifecycle(autoPrint, onClose);

  /* Use the invoice number as the print job / PDF file name. */
  useEffect(() => {
    if (!saleData.invoiceNo) return;

    const previousTitle = document.title;
    document.title = `Invoice ${saleData.invoiceNo}`;

    return () => {
      document.title = previousTitle;
    };
  }, [saleData.invoiceNo]);

  const invoiceBy = cashierName || saleData.invoiceBy || "";

  /* hideAmounts blanks every money column — used for the gift copy. */
  const buildSheet = (hideAmounts: boolean) => (
    <div className="bill-sheet bg-white px-3 py-4 text-[12px] leading-snug text-black">
        {/* ============================================= */}
        {/* 1. HEADER                                      */}
        {/* ============================================= */}

        <header className="text-center">
          <div className="flex justify-center">
            {storeInfo.logoUrl ? (
              <img
                src={storeInfo.logoUrl}
                alt={storeInfo.name ?? "Store logo"}
                className="h-10 w-auto object-contain"
              />
            ) : (
              <div className="flex h-10 items-center justify-center rounded-md border border-black px-3 text-base font-bold uppercase tracking-wide">
                {storeInfo.name ?? "Artisan"}
              </div>
            )}
          </div>

          <p className="mt-2 text-[11px] leading-snug">{storeInfo.address}</p>
          <p className="text-[11px]">Tel: {storeInfo.phone}</p>
        </header>

        <div className="bill-hr my-2 border-t border-black" />

        {/* Metadata block */}
        <section className="border border-black px-2 py-1.5 text-[11px]">
          <p>VAT Registration No: {storeInfo.vatRegistration}</p>
          <p>Invoice No: {saleData.invoiceNo}</p>
          <p>Date: {saleData.date}</p>
          <p>Invoice By: {invoiceBy}</p>
        </section>

        {/* ============================================= */}
        {/* 2. BILL HEADER & TABLE                         */}
        {/* ============================================= */}

        <h2 className="mt-2 text-center text-sm font-bold tracking-wide">
          BILL
        </h2>

        <div className="bill-hr mt-1 border-t border-black" />

        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-black text-left">
              <th className="py-1 pr-1 font-semibold">Product Details</th>
              <th className="px-1 py-1 text-right font-semibold">VAT(%)</th>
              <th className="px-1 py-1 text-right font-semibold">Qty</th>
              <th className="px-1 py-1 text-right font-semibold">Rate</th>
              <th className="py-1 pl-1 text-right font-semibold">Total</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item, index) => (
              <tr
                key={`${item.barcode}-${index}`}
                className="border-b border-dashed border-black/50"
              >
                <td className="py-1 pr-1 align-top">
                  <span className="block font-medium">{item.name}</span>
                  <span className="block text-[10px] text-black/70">
                    {item.barcode}
                  </span>
                </td>
                <td className="px-1 py-1 text-right align-top tabular-nums">
                  {hideAmounts ? "" : money(item.vatPercent)}
                </td>
                <td className="px-1 py-1 text-right align-top tabular-nums">
                  {item.qty}
                </td>
                <td className="px-1 py-1 text-right align-top tabular-nums">
                  {hideAmounts ? "" : money(item.unitPrice)}
                </td>
                <td className="py-1 pl-1 text-right align-top tabular-nums">
                  {hideAmounts ? "" : money(item.total)}
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr className="border-t border-black font-semibold">
              <td className="py-1">Total Quantity:</td>
              <td className="py-1" />
              <td className="px-1 py-1 text-right tabular-nums">
                {items.reduce((sum, item) => sum + item.qty, 0) ||
                  saleData.totalQty}
              </td>
              <td className="py-1" />
              <td className="py-1" />
            </tr>
          </tfoot>
        </table>

        {/* ============================================= */}
        {/* 3. PAYMENT & CALCULATION SUMMARY               */}
        {/* ============================================= */}

        {/* The gift sheet carries product information only — no payment or
            transaction summary. */}

        {!hideAmounts && (
          <>
        <div className="bill-hr my-2 border-t border-black" />

        <section className="ml-auto w-full max-w-[240px] text-[11px]">
          <SummaryRow
            label="Total Product Price:"
            value={saleData.totalProductPrice}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Discount Percent:"
            value={saleData.discountPercent}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Discount Amount:"
            value={saleData.discountAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Adjustment:"
            value={saleData.adjustmentAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Sub Total:"
            value={saleData.subTotal}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Exchanged Product Amount:"
            value={saleData.exchangedProductAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="VAT:"
            value={saleData.vatAmount}
            hideValue={hideAmounts}
          />

          <div className="bill-hr my-1 border-t border-black" />
          <SummaryRow
            label="Total Payable:"
            value={saleData.totalPayable}
            strong
            hideValue={hideAmounts}
          />
          <div className="bill-hr mb-1 border-t border-black" />

          <SummaryRow
            label="Cash Amount:"
            value={saleData.cashAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Card Amount:"
            value={saleData.cardAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Mobile Payment Amount:"
            value={saleData.mfsAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Credit Slip Amount:"
            value={saleData.slipAmount}
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Voucher Amount:"
            value={saleData.voucherAmount}
            hideValue={hideAmounts}
          />

          <div className="bill-hr my-1 border-t border-black" />

          <SummaryRow
            label="Total Received:"
            value={saleData.totalReceived}
            strong
            hideValue={hideAmounts}
          />
          <SummaryRow
            label="Change:"
            value={saleData.changeAmount}
            strong
            alwaysShow
            hideValue={hideAmounts}
          />

          <div className="flex items-baseline justify-between gap-2">
            <span>Payment Mode:</span>
            <span className="font-semibold">{saleData.paymentMode}</span>
          </div>
        </section>
          </>
        )}

        {/* ============================================= */}
        {/* 4. POLICY, FOOTER & BRANDING                   */}
        {/* ============================================= */}

        <div className="bill-hr my-2 border-t border-black" />

        <p className="text-center text-[11px] font-bold">
          Any discounted items cannot be refunded
        </p>

        <ul className="mt-1 space-y-0.5 text-[10px] leading-snug">
          {POLICY_NOTES.map((note) => (
            <li key={note} className="flex gap-1">
              <span>&bull;</span>
              <span>{note}</span>
            </li>
          ))}
        </ul>

        <div className="bill-hr my-2 border-t border-black" />

        <p className="text-center text-sm font-bold">Thank You for Shopping</p>

        <p className="mt-1 text-center text-[9px] text-black/80">
          Software by White Services Technology. www.white.services
        </p>
      </div>
  );

  const bill = (
    <div id="bill-print-root">
      {/* Either the normal bill, or the gift sheet on its own. */}
      {!giftOnly && buildSheet(false)}

      {giftOnly && buildSheet(true)}

      {giftCopy && !giftOnly && (
        <>
          <div className="bill-page-break" />
          {buildSheet(true)}
        </>
      )}

      {/* A slip refund gets the refund receipt on its own page of the same
          print job, so both always come out together. */}
      {creditSlip && !giftCopy && !giftOnly && (
        <div className="bill-page-break" />
      )}
      {creditSlip && (
        <CreditSlipSheet slip={creditSlip} storeInfo={storeInfo} />
      )}

      <style>{PRINT_STYLES}</style>
    </div>
  );

  return createPortal(bill, document.body);
}

// ======================================================
// CREDIT SLIP ONLY
// ======================================================

/* A print job that carries only the refund credit slip — used by the Sale
   screen's "Ref Slip" button, which reprints a slip with no bill. */
export function CreditSlipPrintReceipt({
  slip,
  storeInfo,
  autoPrint = false,
  onClose,
}: {
  slip: CreditSlipData;
  storeInfo: BillStoreInfo;
  autoPrint?: boolean;
  onClose?: () => void;
}) {
  usePrintLifecycle(autoPrint, onClose);

  const sheet = (
    <div id="bill-print-root">
      <CreditSlipSheet slip={slip} storeInfo={storeInfo} />

      <style>{PRINT_STYLES}</style>
    </div>
  );

  return createPortal(sheet, document.body);
}
