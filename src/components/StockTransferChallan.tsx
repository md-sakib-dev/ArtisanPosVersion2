import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import JsBarcode from "jsbarcode";

import logo from "../assets/abc.png";

// ======================================================
// TYPES
// ======================================================

/** One printed challan line. */
export interface ChallanItem {
  barcode: string;
  group: string;
  type: string;
  category: string;
  style: string;
  brand: string;
  size: string;
  color: string;
  price: number;
  qty: number;
}

/** Everything printed on the stock transfer challan. */
export interface ChallanData {
  /** Challan / transfer number — printed under the barcode. */
  challanNo: string;
  /** Pre-formatted challan date, e.g. "2026-12-08". */
  challanDate: string;
  /** Destination branch name. */
  branchName: string;
  /** Destination branch VAT registration number. */
  vatRegNo: string;
  items: ChallanItem[];
  preparedBy: string;
  /** Banner title — defaults to STOCK TRANSFER CHALLAN. */
  title?: string;
  companyName?: string;
  logoUrl?: string;
}

interface StockTransferChallanProps {
  data: ChallanData;
  /** Fire window.print() once the sheet has painted (right after a save). */
  autoPrint?: boolean;
  /** Called when the preview is closed or the print dialog finishes. */
  onClose: () => void;
}

// ======================================================
// DEFAULTS
// ======================================================

const DEFAULT_TITLE = "STOCK TRANSFER CHALLAN";

const COLUMNS = [
  "SL",
  "Barcode",
  "Group",
  "Type",
  "Category",
  "Style",
  "Brand",
  "Size",
  "Color",
  "Price",
  "Qty",
];

/* Compact widths so eleven columns fit A4 portrait without clipping. */
const COLUMN_WIDTHS = [
  "4%",
  "14%",
  "9%",
  "8%",
  "10%",
  "9%",
  "9%",
  "6%",
  "8%",
  "11.5%",
  "11.5%",
];

// ======================================================
// HELPERS
// ======================================================

const money = (value: number): string => (Number(value) || 0).toFixed(2);

const text = (value: string | null | undefined): string =>
  value && value.trim() ? value.trim() : "—";

// ======================================================
// PRINT RULES
// ======================================================

/*
 * The preview overlay is visible on screen; in print everything outside
 * the challan is hidden, the overlay chrome is dropped and the sheet is
 * reset to a plain full-width A4 page.
 */
const PRINT_STYLES = `
@media print {
  body {
    background: #ffffff !important;
    margin: 0 !important;
  }

  body * {
    visibility: hidden;
  }

  #challan-print-root,
  #challan-print-root * {
    visibility: visible;
  }

  #challan-print-root {
    display: block !important;
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    margin: 0;
    padding: 0;
  }

  #challan-print-root .challan-overlay {
    position: static !important;
    display: block !important;
    background: transparent !important;
    padding: 0 !important;
    overflow: visible !important;
    backdrop-filter: none !important;
  }

  #challan-print-root .challan-scroll {
    max-height: none !important;
    overflow: visible !important;
    padding: 0 !important;
  }

  #challan-print-root .challan-sheet {
    width: 100% !important;
    max-width: none !important;
    /* Keep the sky-blue banner and ash table header on paper. */
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  #challan-print-root .challan-table {
    break-inside: auto;
    page-break-inside: auto;
  }

  #challan-print-root .challan-table thead {
    display: table-header-group;
  }

  #challan-print-root .challan-table tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* The total row belongs at the end of the table, not on every page. */
  #challan-print-root .challan-table tfoot {
    display: table-row-group;
  }

  #challan-print-root .challan-signature {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .no-print {
    display: none !important;
  }

  @page {
    size: A4 portrait;
    margin: 10mm;
  }
}
`;

// ======================================================
// PRINT LIFECYCLE
// ======================================================

function usePrintLifecycle(autoPrint: boolean, onClose: () => void) {
  useEffect(() => {
    if (!autoPrint) return;

    /* Wait for the barcode SVG to be laid out before printing. */
    const timeoutId = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timeoutId);
  }, [autoPrint]);

  useEffect(() => {
    const handleAfterPrint = () => onClose();

    window.addEventListener("afterprint", handleAfterPrint);

    /* Safety net for browsers that never fire afterprint. */
    const fallbackId = window.setTimeout(() => {
      /* Only close automatically for an auto-print job. */
      if (autoPrint) onClose();
    }, 15000);

    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      window.clearTimeout(fallbackId);
    };
  }, [autoPrint, onClose]);
}

// ======================================================
// STOCK TRANSFER CHALLAN
// ======================================================

export default function StockTransferChallan({
  data,
  autoPrint = false,
  onClose,
}: StockTransferChallanProps) {
  const barcodeRef = useRef<SVGSVGElement>(null);

  usePrintLifecycle(autoPrint, onClose);

  const title = data.title ?? DEFAULT_TITLE;
  const totalQty = data.items.reduce((sum, item) => sum + item.qty, 0);

  /* Real CODE128 barcode of the challan number, drawn as inline SVG. */
  useEffect(() => {
    const svg = barcodeRef.current;

    if (!svg || !data.challanNo) return;

    try {
      JsBarcode(svg, data.challanNo, {
        format: "CODE128",
        displayValue: false,
        lineColor: "#000000",
        background: "#ffffff",
        /* Narrow modules keep a long challan number inside its column. */
        width: 1.1,
        height: 44,
        margin: 0,
      });
    } catch (error) {
      console.error("Challan barcode could not be rendered:", error);
    }
  }, [data.challanNo]);

  const sheet = (
    <div
      id="challan-print-root"
      className="fixed inset-0 z-[60]"
    >
      <div className="challan-overlay fixed inset-0 flex flex-col bg-black/50 p-3 backdrop-blur-[2px]">
        {/* PREVIEW TOOLBAR (screen only) */}
        <div className="no-print mx-auto mb-2 flex w-full max-w-[210mm] shrink-0 items-center justify-between gap-3 rounded-md border border-[#DDE5DF] bg-white px-3 py-2 shadow-lg">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#17231D]">
              {title}
            </p>
            <p className="text-[10px] text-[#66736B]">
              {data.challanNo} · {data.challanDate}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#0E9351] px-3.5 text-[11px] font-semibold text-white transition hover:bg-[#10673E] active:scale-[0.98]"
            >
              Print Challan
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center justify-center rounded-md border border-[#DDE5DF] bg-white px-3.5 text-[11px] font-medium text-[#10673E] transition hover:border-[#0E9351] hover:bg-[#F1F8F3] active:scale-[0.98]"
            >
              Close
            </button>
          </div>
        </div>

        {/* A4 SHEET */}
        <div className="challan-scroll flex-1 overflow-auto">
          <div className="challan-sheet mx-auto w-[210mm] max-w-full bg-white px-[10mm] py-[8mm] text-[10px] leading-snug text-black shadow-2xl">
            {/* ============================================= */}
            {/* 1. HEADER — LOGO · TITLE BANNER · BARCODE       */}
            {/* ============================================= */}

            <div className="flex items-start justify-between gap-6">
              {/* LEFT: COMPANY + METADATA */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <img
                    src={data.logoUrl ?? logo}
                   
                    className="h-11 w-auto max-w-[34mm] object-contain"
                  />

                 
                </div>

                {/* METADATA BLOCK */}
                <table className="mt-3 w-[84mm] max-w-full border-collapse border border-black text-[9px]">
                  <tbody>
                    <tr className="border-b border-black">
                      <th className="w-[30mm] border-r border-black px-2 py-1 text-left font-bold">
                        Branch Name
                      </th>
                      <td className="px-2 py-1 font-medium">
                        {text(data.branchName)}
                      </td>
                    </tr>

                    <tr className="border-b border-black">
                      <th className="border-r border-black px-2 py-1 text-left font-bold">
                        VAT Reg. No.
                      </th>
                      <td className="px-2 py-1 font-medium tabular-nums">
                        {text(data.vatRegNo)}
                      </td>
                    </tr>

                    <tr className="border-b border-black">
                      <th className="border-r border-black px-2 py-1 text-left font-bold">
                        Challan No.
                      </th>
                      <td className="px-2 py-1 font-semibold tabular-nums">
                        {text(data.challanNo)}
                      </td>
                    </tr>

                    <tr>
                      <th className="border-r border-black px-2 py-1 text-left font-bold">
                        Challan Date
                      </th>
                      <td className="px-2 py-1 font-medium tabular-nums">
                        {text(data.challanDate)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* RIGHT: SKY-BLUE TITLE BANNER + BARCODE */}
              <div className="w-[70mm] shrink-0">
                <div className="border border-black bg-[#CFE6F7] px-2 py-[7px] text-center">
                  <span className="text-[12px] font-extrabold uppercase leading-tight tracking-[0.04em]">
                    {title}
                  </span>
                </div>

                <div className="mt-2 flex flex-col items-center">
                  <svg ref={barcodeRef} className="max-w-full" />

                  <p className="mt-1 text-[9px] font-semibold tabular-nums tracking-[0.04em]">
                    {data.challanNo}
                  </p>
                </div>
              </div>
            </div>

            {/* ============================================= */}
            {/* 2. ITEM TABLE                                  */}
            {/* ============================================= */}

            <table className="challan-table mt-4 w-full table-fixed border-collapse border border-black text-[8px] leading-[1.2]">
              <colgroup>
                {COLUMN_WIDTHS.map((width, index) => (
                  <col key={`${COLUMNS[index]}-${index}`} style={{ width }} />
                ))}
              </colgroup>

              <thead>
                <tr className="bg-[#E3E3E3] text-black">
                  {COLUMNS.map((column) => (
                    <th
                      key={column}
                      className="border border-black px-[2px] py-[4px] text-center align-middle text-[7.5px] font-bold uppercase tracking-[0.02em]"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {data.items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={COLUMNS.length}
                      className="border border-black px-2 py-3 text-center text-[8px]"
                    >
                      No items on this challan
                    </td>
                  </tr>
                ) : (
                  data.items.map((item, index) => (
                    <tr key={`${item.barcode}-${index}`}>
                      <td className="border border-black px-[2px] py-[3.5px] text-center tabular-nums align-middle">
                        {index + 1}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-all">
                        {item.barcode}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.group)}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.type)}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.category)}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.style)}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.brand)}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.size)}
                      </td>
                      <td className="border border-black px-[2px] py-[3.5px] text-center align-middle break-words">
                        {text(item.color)}
                      </td>
                      <td className="border border-black px-[3px] py-[3.5px] text-right align-middle tabular-nums">
                        {money(item.price)}
                      </td>
                      <td className="border border-black px-[3px] py-[3.5px] text-right align-middle font-semibold tabular-nums">
                        {item.qty}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

              <tfoot>
                <tr className="bg-white font-bold">
                  <td
                    colSpan={COLUMNS.length - 1}
                    className="border border-black px-2 py-[4px] text-right align-middle"
                  >
                    Total Quantity
                  </td>
                  <td className="border border-black px-[3px] py-[4px] text-right align-middle tabular-nums">
                    {totalQty}
                  </td>
                </tr>
              </tfoot>
            </table>

            {/* ============================================= */}
            {/* 3. SIGNATURE                                   */}
            {/* ============================================= */}

            <div className="challan-signature mt-12 flex justify-end">
              <div className="w-[58mm] text-center">
                <div className="border-t border-black pt-1 text-[9px] font-bold">
                  Prepared By
                </div>
                <p className="mt-0.5 text-[8.5px] text-black/70">
                  {text(data.preparedBy)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(
    <>
      {sheet}
      <style>{PRINT_STYLES}</style>
    </>,
    document.body
  );
}
