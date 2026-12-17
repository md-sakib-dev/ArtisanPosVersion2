import {
  BadgePercent,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  FileText,
  Hash,
  Loader2,
  Mail,
  Package,
  Phone,
  Printer,
  ReceiptText,
  RotateCcw,
  Undo2,
  User,
  X,
} from "lucide-react";

import { useCallback, useState, type ReactNode } from "react";

import PendingChallanModal, {
  type PendingChallan,
  type PendingChallanLine,
} from "../../components/PendingChallanModal";
import { getCustomerByPhone } from "../../api/customerApi";
import { refundProductReturn } from "../../api/productReturnApi";

// ======================================================
// TYPES
// ======================================================

type Toast =
  | {
      message: string;
      type: "success" | "error";
    }
  | null;

/** One refund line — the challan line plus the qty the cashier keeps. */
type RefundCartItem = PendingChallanLine;

// ======================================================
// CONSTANTS
// ======================================================

const CASH = "Cash";
const CREDIT_SLIP = "Credit slip";

const refundTypeOptions = [CASH, CREDIT_SLIP];

const r2 = (value: number): number =>
  Math.round((Number(value) || 0) * 100) / 100;

// ======================================================
// REUSABLE STYLES
// ======================================================

const smallInputClass = `
  h-8
  w-full
  rounded-md
  border
  border-[#DDE5DF]
  bg-white
  px-2.5
  text-xs
  text-[#17231D]
  outline-none
  transition
  placeholder:text-[#9AA29C]
  focus:border-[#0E9351]
  focus:ring-2
  focus:ring-[#0E9351]/15
  disabled:cursor-not-allowed disabled:bg-[#F3F4F2] disabled:text-gray-400
`;

const lockedInputClass = `
  h-8
  w-full
  cursor-not-allowed
  rounded-md
  border
  border-[#E3E7E0]
  bg-[#F3F4F2]
  px-2.5
  text-xs
  font-medium
  text-[#66736B]
  outline-none
`;

const secondaryButtonClass = `
  inline-flex
  h-9
  items-center
  justify-center
  gap-1.5
  rounded-md
  border
  border-[#DDE5DF]
  bg-white
  px-3.5
  text-xs
  font-medium
  text-[#10673E]
  transition
  hover:border-[#0E9351]
  hover:bg-[#F1F8F3]
  active:scale-[0.98]
`;

// ======================================================
// FIELD
// ======================================================

interface FieldProps {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
}

function Field({ label, icon, children }: FieldProps) {
  return (
    <div className="min-w-0">
      <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-[#66736B]">
        {icon}
        {label}
      </label>

      {children}
    </div>
  );
}

// ======================================================
// SALES REFUND (MAIN)
// ======================================================

function SalesRefund() {
  // ====================================================
  // FORM STATE
  // ====================================================

  const [refundType, setRefundType] = useState("");

  const [creditSlipNo, setCreditSlipNo] = useState("");

  const [customerPhone, setCustomerPhone] = useState("");

  const [customerName, setCustomerName] = useState("");

  const [customerEmail, setCustomerEmail] = useState("");

  // ====================================================
  // REFUND CART
  // ====================================================

  const [cartItems, setCartItems] = useState<RefundCartItem[]>([]);

  const [challanNo, setChallanNo] = useState("");

  /** Return request the loaded challan belongs to (needed by the refund API). */
  const [returnId, setReturnId] = useState<number | null>(null);

  // ====================================================
  // UI STATE
  // ====================================================

  const [isRefunding, setIsRefunding] = useState(false);

  const [isChallanOpen, setIsChallanOpen] = useState(false);

  const [toast, setToast] = useState<Toast>(null);

  // ====================================================
  // TOAST
  // ====================================================

  const showToast = useCallback(
    (message: string, type: "success" | "error") => {
      setToast({ message, type });

      window.setTimeout(() => {
        setToast(null);
      }, 2600);
    },
    [],
  );

  // ====================================================
  // PENDING CHALLAN → CUSTOMER + CART
  // ====================================================

  const handleChallanApply = useCallback(
    (challan: PendingChallan) => {
      setChallanNo(challan.returnRequestNo);
      setReturnId(challan.returnId);
      setCartItems(challan.lines);

      const phone = (challan.customerContactNumber ?? "").trim();

      setCustomerPhone(phone);
      setCustomerName("");
      setCustomerEmail("");

      if (phone) {
        getCustomerByPhone(phone)
          .then((customer) => {
            if (!customer) return;

            setCustomerName(customer.customerName ?? "");
            setCustomerEmail(customer.emailAddress ?? "");
          })
          .catch((err) => {
            console.error("Customer lookup error:", err);
          });
      }

      showToast(
        `${challan.returnRequestNo} loaded into the refund`,
        "success",
      );
    },
    [showToast],
  );

  // ====================================================
  // CART HANDLERS
  // ====================================================

  const handleRemoveItem = (id: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qty: item.qty - 1 } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const handleClearCart = () => {
    setCartItems([]);
    setChallanNo("");
    setReturnId(null);
  };

  /* Clears every field on the page so the next refund starts blank. */
  const resetForm = () => {
    setRefundType("");
    setCreditSlipNo("");
    setCustomerPhone("");
    setCustomerName("");
    setCustomerEmail("");
    setCartItems([]);
    setChallanNo("");
    setReturnId(null);
  };

  // ====================================================
  // CALCULATIONS
  // ====================================================

  const totalProductPrice = r2(
    cartItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
  );

  const discountAmount = r2(
    cartItems.reduce(
      (sum, item) =>
        sum + item.qty * (item.unitPrice - item.unitPriceAfterDiscount),
      0,
    ),
  );

  const priceAfterDiscount = r2(totalProductPrice - discountAmount);

  const vatAmount = r2(
    cartItems.reduce(
      (sum, item) => sum + item.qty * item.unitVatAfterDiscount,
      0,
    ),
  );

  const discountPercent =
    totalProductPrice > 0
      ? r2((discountAmount / totalProductPrice) * 100)
      : 0;

  const isCreditSlip = refundType === CREDIT_SLIP;

  /* Cash refunds the product price after discount; a credit slip also carries
     the VAT of the returned goods. */
  const returnAmount = r2(
    isCreditSlip ? priceAfterDiscount + vatAmount : priceAfterDiscount,
  );

  // ====================================================
  // RETURN ACTION
  // ====================================================

  /* PATCH /api/ProductReturns/{returnId}/refund */
  const handleReturn = async () => {
    if (!refundType) {
      showToast("Select a refund type first", "error");
      return;
    }

    if (cartItems.length === 0 || returnId === null) {
      showToast("Load a pending challan first", "error");
      return;
    }

    if (isCreditSlip && !creditSlipNo.trim()) {
      showToast("Enter the credit slip number", "error");
      return;
    }

    if (isRefunding) return;

    setIsRefunding(true);

    try {
      const res = await refundProductReturn(returnId, {
        refundType,
        creditSlipNo: isCreditSlip ? creditSlipNo.trim() : undefined,
        refundAmount: returnAmount,
      });

      if (res.success === false) {
        showToast(res.message || "Refund could not be processed", "error");
        return;
      }

      showToast(
        `Refund processed — ${returnAmount.toFixed(2)} BDT`,
        "success",
      );

      resetForm();
    } catch (err) {
      console.error("Refund error:", err);
      showToast("Refund could not be processed", "error");
    } finally {
      setIsRefunding(false);
    }
  };

  // ====================================================
  // UI
  // ====================================================

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#F5F7F3] text-[#17231D]">
      <style>{`
        @keyframes rf-fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes rf-pop {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DDE5DF] bg-white px-[clamp(8px,1vw,16px)] py-2 shadow-[0_1px_2px_rgba(35,42,35,0.06)]">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#10673E] text-white">
            <RotateCcw size={16} />
          </div>

          <div>
            <h1 className="text-sm font-semibold leading-none text-[#17231D]">
              Sales Refund
            </h1>

            <p className="mt-0.5 text-[9px] text-[#66736B]">
              Process refunds against credit slips &amp; returned items
            </p>
          </div>
        </div>

        <span className="hidden items-center gap-1.5 rounded-full bg-[#E8F5ED] px-2.5 py-1 text-[9px] font-semibold text-[#66736B] sm:inline-flex">
          <ReceiptText size={11} />
          Challan: {challanNo || "—"}
        </span>
      </header>

      {/* SCROLLABLE CONTENT */}

      <div className="min-h-0 flex-1 space-y-3 overflow-auto px-[clamp(8px,1vw,16px)] py-3">
        {/* REFUND DETAILS CARD */}

        <section className="rounded-lg border border-[#DDE5DF] bg-white p-4 shadow-[0_1px_3px_rgba(35,42,35,0.05)]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ReceiptText size={14} className="text-[#10673E]" />

              <h2 className="text-xs font-semibold text-[#17231D]">
                Refund Details
              </h2>
            </div>
          </div>

          {/* ROW 1 — Refund Type / Credit Slip / Return Request No / Pending Challan */}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <Field label="Refund Type" icon={<RotateCcw size={13} />}>
              <div className="relative">
                <select
                  value={refundType}
                  onChange={(e) => setRefundType(e.target.value)}
                  className={`
                    ${smallInputClass}
                    appearance-none
                    pr-8
                    ${refundType ? "" : "text-[#9AA29C]"}
                  `}
                >
                  <option value="" disabled>
                    Select refund type
                  </option>

                  {refundTypeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A938B]"
                />
              </div>
            </Field>

            <Field label="Credit Slip No" icon={<Hash size={13} />}>
              <input
                type="text"
                disabled={!isCreditSlip}
                value={creditSlipNo}
                onChange={(e) => setCreditSlipNo(e.target.value)}
                className={smallInputClass}
                placeholder="Enter credit slip number"
              />
            </Field>

            <Field label="Return Request No" icon={<FileText size={13} />}>
              <input
                type="text"
                readOnly
                value={challanNo}
                className={lockedInputClass}
                placeholder="—"
              />
            </Field>

            <Field label="Pending Request" icon={<FileText size={13} />}>
              <button
                type="button"
                onClick={() => setIsChallanOpen(true)}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-[#0E9351] px-3 text-[10px] font-semibold tracking-wide text-white shadow-sm transition hover:bg-[#10673E] active:scale-[0.98]"
              >
                <FileText size={13} />
                PENDING REQUEST
              </button>
            </Field>
          </div>

          {/* ROW 2 — Customer info */}

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Field label="Customer Phone No" icon={<Phone size={13} />}>
              <input
                readOnly
                value={customerPhone}
                className={lockedInputClass}
                placeholder="Phone number"
              />
            </Field>

            <Field label="Customer Name" icon={<User size={13} />}>
              <input
                readOnly
                value={customerName}
                className={lockedInputClass}
                placeholder="Full name"
              />
            </Field>

            <Field
              label="Customer Email Address"
              icon={<Mail size={13} />}
            >
              <input
                type="email"
                readOnly
                value={customerEmail}
                className={lockedInputClass}
                placeholder="Email address"
              />
            </Field>
          </div>
        </section>

        {/* REFUND CART TABLE */}

        <section className="rounded-lg border border-[#DDE5DF] bg-white p-4 shadow-[0_1px_3px_rgba(35,42,35,0.05)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Package size={14} className="text-[#10673E]" />

              <h2 className="text-xs font-semibold text-[#17231D]">
                Refund Cart
              </h2>
            </div>

            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={handleClearCart}
                className={secondaryButtonClass}
              >
                <X size={13} />
                Clear Cart
              </button>
            )}
          </div>

          <div className="max-h-[190px] overflow-auto rounded-md border border-[#E6EAE3]">
            <table className="w-full min-w-[760px] border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#10673E] text-white">
                <tr>
                  <th className="px-3 py-2.5 text-left text-[10px] font-semibold">
                    Product Name
                  </th>

                  <th className="px-3 py-2.5 text-left text-[10px] font-semibold">
                    Invoice No
                  </th>

                  <th className="px-3 py-2.5 text-center text-[10px] font-semibold">
                    Quantity
                  </th>

                  <th className="px-3 py-2.5 text-right text-[10px] font-semibold">
                    Unit Price
                  </th>

                  <th className="px-3 py-2.5 text-center text-[10px] font-semibold">
                    Discount %
                  </th>

                  <th className="px-3 py-2.5 text-right text-[10px] font-semibold">
                    Net Amount
                  </th>

                  <th className="px-3 py-2.5 text-center text-[10px] font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {cartItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-[10px] text-[#9AA29C]"
                    >
                      No products loaded yet — press the Pending Request
                      button to load a returned challan
                    </td>
                  </tr>
                ) : (
                  cartItems.map((item) => {
                    const itemNet = r2(
                      item.qty * item.unitPriceAfterDiscount,
                    );

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-[#ECEFEA] transition-colors hover:bg-[#F1F8F3]"
                      >
                        <td className="px-3 py-2.5 font-medium text-[#17231D]">
                          {item.productName || item.barcode || "-"}
                        </td>

                        <td className="px-3 py-2.5 text-[11px] text-[#66736B]">
                          {item.invoiceNo || "-"}
                        </td>

                        <td className="px-3 py-2.5 text-center font-semibold tabular-nums text-[#17231D]">
                          {item.qty}
                        </td>

                        <td className="px-3 py-2.5 text-right tabular-nums text-[#17231D]">
                          {item.unitPrice.toFixed(2)}
                        </td>

                        <td className="px-3 py-2.5 text-center tabular-nums text-[#66736B]">
                          {item.discountPercent > 0
                            ? `${item.discountPercent}%`
                            : "-"}
                        </td>

                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#10673E]">
                          {itemNet.toFixed(2)}
                        </td>

                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            title="Remove one"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8A938B] transition hover:bg-[#FCECEC] hover:text-[#B84A4A]"
                          >
                            <X size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* RETURN SUMMARY CARD */}

        <section className="rounded-lg border border-[#DDE5DF] bg-white p-4 shadow-[0_1px_3px_rgba(35,42,35,0.05)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BadgePercent size={14} className="text-[#10673E]" />

              <h2 className="text-xs font-semibold text-[#17231D]">
                Return Calculation
              </h2>
            </div>

            {/* Cart summary strip */}

            {cartItems.length > 0 ? (
              <div className="flex items-center gap-1.5 rounded-md border border-[#DDE5DF] bg-[#F1F8F3] px-2 py-1">
                <Package size={12} className="text-[#10673E]" />

                <span className="text-[10px] font-medium text-[#17231D]">
                  {cartItems.length} item
                  {cartItems.length > 1 ? "s" : ""} in cart
                </span>
              </div>
            ) : (
              <span className="text-[10px] text-[#9AA29C]">
                No product selected
              </span>
            )}
          </div>

          {/* TOTALS GRID */}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Field
              label="Total Product Price"
              icon={<ReceiptText size={13} />}
            >
              <input
                readOnly
                value={totalProductPrice.toFixed(2)}
                className={lockedInputClass}
              />
            </Field>

            <Field
              label="Discount Percent"
              icon={<BadgePercent size={13} />}
            >
              <div className="relative">
                <input
                  readOnly
                  value={discountPercent.toFixed(2)}
                  className={`${lockedInputClass} pr-7`}
                />

                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#8A938B]">
                  %
                </span>
              </div>
            </Field>

            <Field
              label="Discount Amount"
              icon={<BadgePercent size={13} />}
            >
              <input
                readOnly
                value={discountAmount.toFixed(2)}
                className={lockedInputClass}
              />
            </Field>

            <Field
              label="Price After Discount"
              icon={<ReceiptText size={13} />}
            >
              <input
                readOnly
                value={priceAfterDiscount.toFixed(2)}
                className={lockedInputClass}
              />
            </Field>

            <Field label="VAT Amount" icon={<ReceiptText size={13} />}>
              <input
                readOnly
                value={vatAmount.toFixed(2)}
                className={lockedInputClass}
              />
            </Field>

            <Field label="Return Amount" icon={<Undo2 size={13} />}>
              <input
                readOnly
                value={returnAmount.toFixed(2)}
                className="h-8 w-full cursor-not-allowed rounded-md border border-[#0E9351]/30 bg-[#E8F5ED] px-2.5 text-xs font-bold text-[#10673E] outline-none"
              />

              <p className="mt-1 text-[9px] leading-tight text-[#8A938B]">
                {isCreditSlip
                  ? "Credit slip: price after discount + VAT"
                  : "Cash: price after discount"}
              </p>
            </Field>
          </div>

          {/* ACTION BUTTONS */}

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#ECEFEA] pt-3">
            <button
              type="button"
              onClick={() =>
                showToast("Refund slip reprint requested", "success")
              }
              className={secondaryButtonClass}
            >
              <Printer size={13} />
              Ref. Slip Reprint
            </button>

            <button
              type="button"
              onClick={handleReturn}
              disabled={isRefunding}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#0E9351] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#10673E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRefunding ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Undo2 size={16} />
              )}
              {isRefunding ? "Refunding..." : "Refund"}
            </button>
          </div>
        </section>
      </div>

      {/* PENDING CHALLAN MODAL */}

      <PendingChallanModal
        key={String(isChallanOpen)}
        open={isChallanOpen}
        onClose={() => setIsChallanOpen(false)}
        onApply={handleChallanApply}
      />

      {/* TOAST */}

      {toast && (
        <div className="fixed bottom-8 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-md border border-[#DDE5DF] bg-[#10673E] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast.type === "success" ? (
            <CheckCircle2 size={15} className="text-[#8FBF7F]" />
          ) : (
            <CircleAlert size={15} className="text-[#F08080]" />
          )}

          {toast.message}
        </div>
      )}
    </div>
  );
}

export default SalesRefund;
