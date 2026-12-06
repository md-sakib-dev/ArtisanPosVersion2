import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  Loader2,
  Package,
  Phone,
  ShoppingBag,
  X,
} from "lucide-react";
import {
  getCustomerRecentProducts,
  type CustomerRecentProduct,
} from "../api/productReturnApi";

// ======================================================
// HELPERS
// ======================================================

const r2 = (value: number): number =>
  Math.round((Number(value) || 0) * 100) / 100;

const money = (value: number): string => r2(value).toFixed(2);

/** 03 Dec 2026 */
const formatDate = (value: string) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ======================================================
// TYPES
// ======================================================

interface CustomerRecentProductsModalProps {
  customerPhone: string;
  onClose: () => void;
  onSelect: (row: CustomerRecentProduct) => void;
}

// ======================================================
// MODAL
// ======================================================

export default function CustomerRecentProductsModal({
  customerPhone,
  onClose,
  onSelect,
}: CustomerRecentProductsModalProps) {
  const [products, setProducts] = useState<CustomerRecentProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // ====================================================
  // LOAD — GET /api/ProductReturns/customer-recent-products
  // ====================================================

  useEffect(() => {
    const phone = customerPhone.trim();
    if (!phone) return;

    let cancelled = false;

    getCustomerRecentProducts(phone)
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data ?? []);
        if (!res.success) {
          setError(res.message || "Unable to load recent products.");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Customer recent products error:", err);
        setProducts([]);
        setError(
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || "Unable to load recent products for this customer."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customerPhone]);

  // ====================================================
  // RENDER
  // ====================================================

  /* Portalled to <body>: the page wrapper animates with fade-up and keeps a
     transform, which would otherwise trap this fixed overlay inside the page
     column instead of covering the whole screen. */
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#DDE5DF] bg-white shadow-2xl"
        style={{ animation: "fade-up 0.3s ease both" }}
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-gradient-to-r from-[#10673E] to-[#0D5A35] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <ShoppingBag size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Customer Recent Products
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/70">
                <Phone size={11} />
                {customerPhone.trim() || "-"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/80 transition-all hover:bg-white/20 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* ================================================= */}
        {/* BODY — recent products table */}
        {/* ================================================= */}

        <div className="flex min-h-0 flex-1 flex-col gap-4 bg-[#FAFBF9] p-6">
          {error && (
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#E6EAE3] bg-white shadow-sm">
            <div className="flex shrink-0 items-center justify-between border-b border-[#E6EAE3] bg-[#F1F8F3] px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#66736B]">
                <Package size={14} className="text-[#10673E]" />
                Recent Purchases
                {!isLoading && !error && (
                  <span className="rounded-full bg-[#E8F5ED] px-2 py-0.5 text-xs font-semibold text-[#10673E]">
                    {products.length}
                  </span>
                )}
              </h3>

              <span className="text-xs font-medium text-[#8A938B]">
                Pick a product to fill the return line
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#746969]">
                  <Loader2 size={16} className="animate-spin" />
                  Loading recent products...
                </div>
              ) : products.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-[#9AA29C]">
                  <Package size={30} strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-medium">
                    No recent products found
                  </p>
                  <p className="mt-1 text-xs">
                    Nothing purchased with this phone number to return.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EAE3] bg-[#F1F8F3] text-[11px] uppercase tracking-wide text-[#66736B]">
                      <th className="px-3 py-3 font-semibold">Barcode</th>
                      <th className="px-3 py-3 font-semibold">Product</th>
                      <th className="px-3 py-3 font-semibold">Invoice No</th>
                      <th className="px-3 py-3 font-semibold">Invoice Date</th>
                      <th className="px-3 py-3 text-center font-semibold">
                        Qty
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Unit Price
                      </th>
                      <th className="px-3 py-3 text-center font-semibold">
                        Disc %
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Total
                      </th>
                      <th className="px-3 py-3 text-center font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#ECEFEA]">
                    {products.map((row, idx) => {
                      const lineTotal =
                        Number(row.totalPrice) ||
                        (Number(row.unitPrice) || 0) * (Number(row.qty) || 0);

                      return (
                        <tr
                          key={`${row.invoiceNo}-${row.barcode}-${idx}`}
                          className="transition-colors hover:bg-[#F7FBF8]"
                        >
                          <td className="px-3 py-3 font-mono text-xs tracking-wider text-[#66736B]">
                            {row.barcode || "-"}
                          </td>

                          <td
                            className="max-w-[220px] truncate px-3 py-3 text-xs text-[#17231D]"
                            title={row.productName}
                          >
                            {row.productName || "-"}
                          </td>

                          <td className="px-3 py-3 text-xs text-[#66736B]">
                            {row.invoiceNo || "-"}
                          </td>

                          <td className="whitespace-nowrap px-3 py-3 text-xs tabular-nums text-[#66736B]">
                            {formatDate(row.invoiceDate)}
                          </td>

                          <td className="px-3 py-3 text-center">
                            <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-md bg-[#F1F8F3] px-1.5 text-xs font-semibold text-[#10673E]">
                              {row.qty}
                            </span>
                          </td>

                          <td className="px-3 py-3 text-right text-xs tabular-nums text-[#17231D]">
                            {money(row.unitPrice)}
                          </td>

                          <td className="px-3 py-3 text-center text-xs tabular-nums text-[#66736B]">
                            {Number(row.discountPercent) > 0
                              ? `${row.discountPercent}%`
                              : "-"}
                          </td>

                          <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums text-[#10673E]">
                            {money(lineTotal)}
                          </td>

                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => onSelect(row)}
                              className="inline-flex h-7 items-center justify-center gap-1 rounded-md bg-[#0E9351] px-3 text-xs font-semibold text-white transition-all hover:bg-[#10673E] active:scale-[0.98]"
                            >
                              <Check size={13} />
                              Select
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* ================================================= */}
        {/* FOOTER */}
        {/* ================================================= */}

        <div className="flex shrink-0 items-center justify-between border-t border-[#E6EAE3] bg-white px-6 py-4">
          <p className="text-xs text-[#8A938B]">
            {products.length > 0
              ? `${products.length} recent product${
                  products.length === 1 ? "" : "s"
                }`
              : "No products to show"}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#DDE5DF] bg-white px-6 text-sm font-semibold text-[#10673E] transition hover:border-[#0E9351] hover:bg-[#F1F8F3] active:scale-[0.98]"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
