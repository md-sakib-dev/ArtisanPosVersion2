import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  CreditCard,
  Hash,
  Plus,
  Printer,
  Save,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "../../contexts/AuthContext";
import {
  createVoucherSale,
  validateVoucher,
  type VoucherSalePayload,
} from "../../api/voucherSaleApi";
import CardPaymentModal from "../../components/CardPaymentModal";
import MfsPaymentModal from "../../components/MfsPaymentModal";
import VoucherSearchModal from "../../components/VoucherSearchModal";
import {
  PAYMENT_CHANNEL_IDS,
  isDiscountBlockedVoucherType,
  type ChannelPaymentEntry,
} from "../../types/payment";


// ======================================================
// TYPES
// ======================================================

interface VoucherItem {
  id: number;
  /** Voucher row id from the available-for-sale list; 0 when typed by hand. */
  voucherInDetailId: number;
  /** Voucher type name; Reward / WD vouchers block the discount. */
  voucherType: string;
  serial: string;
  expireDate: string;
  qty: number;
  /** Value returned by the voucher validation API. */
  amount: number;
}

type DiscountType = "none" | "percent" | "fixed";
type PaymentMethod = "cash" | "card" | "mobile";


// ======================================================
// CONSTANTS & REUSABLE STYLES
// ======================================================

const VOUCHER_DEFAULT_PRICE = 1000;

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
`;

const readOnlyInputClass = `
  h-8
  w-full
  rounded-md
  border
  border-[#E3E7E0]
  bg-[#F6F8F5]
  px-2.5
  text-right
  text-xs
  font-medium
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
  px-3
  text-xs
  font-medium
  text-[#10673E]
  transition
  hover:border-[#0E9351]
  hover:bg-[#F1F8F3]
  active:scale-[0.98]
`;

const primaryButtonClass = `
  inline-flex
  h-9
  items-center
  justify-center
  gap-1.5
  rounded-md
  bg-[#0E9351]
  px-4
  text-xs
  font-semibold
  text-white
  transition
  hover:bg-[#10673E]
  active:scale-[0.98]
`;

const addButtonClass = `
  flex
  h-8
  items-center
  justify-center
  gap-1.5
  rounded-md
  bg-[#0E9351]
  px-4
  text-xs
  font-semibold
  text-white
  transition
  hover:bg-[#10673E]
  active:scale-[0.98]
`;


// ======================================================
// HELPERS
// ======================================================

function formatDate(iso: string): string {
  if (!iso) {
    return "—";
  }

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}


// ======================================================
// DATE / NUMBER HELPERS
// ======================================================

/* Date input value (yyyy-mm-dd) → ISO string; falls back to now. */
function toIsoExpireDate(value: string): string {
  if (!value) {
    return new Date().toISOString();
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
}

/* yyyy-mm-dd for a local date, the format a date input expects. */
function inputDateValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

/* An expiry must be in the future, so the picker starts at tomorrow. */
function minExpireDateValue(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return inputDateValue(tomorrow);
}

/* Money rounded to 2 decimals. */
function r2(value: number): number {
  return Math.round(value * 100) / 100;
}


// ======================================================
// FIELD
// ======================================================

interface FieldProps {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
}

function Field({
  label,
  icon,
  children,
}: FieldProps) {

  return (
    <div>

      <label className="
        mb-1
        flex
        items-center
        gap-1
        text-[10px]
        font-semibold
        text-[#66736B]
      ">

        {icon}

        {label}

      </label>

      {children}

    </div>
  );
}


// ======================================================
// VOUCHER FORM
// ======================================================

interface VoucherFormProps {
  serial: string;
  expireDate: string;
  isAdding?: boolean;
  onSerialChange: (value: string) => void;
  onExpireDateChange: (value: string) => void;
  onAdd: () => void;
}

function VoucherForm({
  serial,
  expireDate,
  isAdding = false,
  onSerialChange,
  onExpireDateChange,
  onAdd,
}: VoucherFormProps) {

  return (
    <div className="
      flex
      flex-wrap
      items-end
      gap-2
    ">

      <div className="min-w-[160px] flex-1">

        <Field
          label="Voucher Serial"
          icon={<Hash size={13} />}
        >

          <input
            id="voucher-serial-input"
            value={serial}
            onChange={(e) =>
              onSerialChange(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onAdd();
              }
            }}
            placeholder="Scan or type voucher serial"
            className={`
              ${smallInputClass}
              font-mono
            `}
          />

        </Field>

      </div>


      <div className="w-40">

        <Field
          label="Expire Date"
          icon={<CalendarDays size={13} />}
        >

          <input
            type="date"
            value={expireDate}
            min={minExpireDateValue()}
            onChange={(e) =>
              onExpireDateChange(e.target.value)
            }
            className={smallInputClass}
          />

        </Field>

      </div>


      <button
        type="button"
        onClick={onAdd}
        disabled={isAdding}
        className={`
          ${addButtonClass}
          disabled:cursor-not-allowed
          disabled:opacity-60
        `}
      >
        <Plus size={15} />
        {isAdding ? "Adding..." : "Add"}
      </button>

    </div>
  );
}


// ======================================================
// VOUCHER TABLE
// ======================================================

interface VoucherTableProps {
  items: VoucherItem[];
  onRemove: (id: number) => void;
}

function VoucherTable({
  items,
  onRemove,
}: VoucherTableProps) {

  return (
    <div className="
      flex
      min-h-0
      min-w-0
      flex-1
      flex-col
      overflow-hidden
    ">

      <div className="
        min-h-0
        flex-1
        overflow-auto
      ">

        <table className="
          w-full
          min-w-[640px]
          border-collapse
          text-xs
        ">

          <thead className="
            sticky
            top-0
            z-10
            bg-[#10673E]
            text-white
          ">

            <tr>

              <th className="
                px-2
                py-2
                text-center
                text-[10px]
                font-semibold
              ">
                SL
              </th>

              <th className="
                px-3
                py-2
                text-left
                text-[10px]
                font-semibold
              ">
                Voucher Serial
              </th>

              <th className="
                px-3
                py-2
                text-left
                text-[10px]
                font-semibold
              ">
                Expire Date
              </th>

              <th className="
                px-3
                py-2
                text-center
                text-[10px]
                font-semibold
              ">
                Qty
              </th>

              <th className="
                px-3
                py-2
                text-right
                text-[10px]
                font-semibold
              ">
                Total
              </th>

              <th className="
                px-2
                py-2
                text-center
                text-[10px]
                font-semibold
              ">
                Action
              </th>

            </tr>

          </thead>


          <tbody>

            {items.length === 0 ? (

              <tr>

                <td
                  colSpan={6}
                  className="py-10 text-center"
                >

                  <div className="
                    flex
                    flex-col
                    items-center
                    justify-center
                    text-[#9AA29C]
                  ">

                    <ShoppingCart
                      size={30}
                      strokeWidth={1.5}
                    />

                    <p className="
                      mt-2
                      text-xs
                      font-medium
                    ">
                      No vouchers added
                    </p>

                    <p className="mt-1 text-[10px]">
                      Enter a voucher serial above
                      and press Add
                    </p>

                  </div>

                </td>

              </tr>

            ) : (

              items.map((item, index) => (

                <tr
                  key={item.id}
                  className="
                    border-b
                    border-[#ECEFEA]
                    transition-colors
                    hover:bg-[#F1F8F3]
                  "
                >

                  <td className="
                    px-2
                    py-1.5
                    text-center
                    tabular-nums
                    text-[#8A938B]
                  ">
                    {index + 1}
                  </td>

                  <td className="px-3 py-1.5">

                    <span className="
                      font-mono
                      text-[11px]
                      font-medium
                      text-[#17231D]
                    ">
                      {item.serial}
                    </span>

                  </td>

                  <td className="
                    px-3
                    py-1.5
                    text-[#66736B]
                  ">
                    {formatDate(item.expireDate)}
                  </td>

                  <td className="
                    px-3
                    py-1.5
                    text-center
                    text-xs
                    font-semibold
                    tabular-nums
                    text-[#17231D]
                  ">
                    {item.qty}
                  </td>

                  <td className="
                    px-3
                    py-1.5
                    text-right
                    text-xs
                    font-semibold
                    tabular-nums
                    text-[#17231D]
                  ">
                    {(
                      item.qty * item.amount
                    ).toFixed(2)}
                  </td>

                  <td className="px-2 py-1.5 text-center">

                    <button
                      type="button"
                      onClick={() =>
                        onRemove(item.id)
                      }
                      className="
                        inline-flex
                        h-7
                        w-7
                        items-center
                        justify-center
                        rounded-md
                        text-[#B84A4A]
                        transition
                        hover:bg-[#FCECEC]
                      "
                    >
                      <Trash2 size={14} />
                    </button>

                  </td>

                </tr>
              ))

            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}


// ======================================================
// SIDEBAR FIELD
// ======================================================

function SidebarField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {

  return (
    <div>

      <label className="
        mb-1
        block
        text-[10px]
        font-semibold
        text-[#66736B]
      ">
        {label}
      </label>

      {children}

    </div>
  );
}


// ======================================================
// COMPACT FIELD
// ======================================================

function CompactField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {

  return (
    <div className="
      grid
      grid-cols-[95px_1fr]
      items-center
      gap-2
    ">

      <span className="
        text-[10px]
        font-medium
        text-[#66736B]
      ">
        {label}
      </span>

      {children}

    </div>
  );
}


// ======================================================
// PAYMENT METHOD TOGGLE
// ======================================================

function MethodToggle({
  icon,
  label,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex
        h-9
        items-center
        justify-center
        gap-1
        rounded-md
        border
        px-1
        text-[10px]
        font-medium
        transition
        active:scale-[0.98]
        ${
          active
            ? "border-[#0E9351] bg-[#0E9351] text-white"
            : "border-[#DDE5DF] bg-[#F1F8F3] text-[#10673E] hover:border-[#0E9351] hover:bg-[#E8F5ED]"
        }
      `}
    >
      {icon}
      {label}
    </button>
  );
}


// ======================================================
// CHECKOUT SUMMARY (RIGHT PANEL)
// ======================================================

interface CheckoutSummaryProps {
  totalDue: number;
  discountType: DiscountType;
  discountAmount: string;
  /** True for Reward / WD vouchers, which cannot take a discount. */
  discountDisabled: boolean;
  totalReceived: string;
  refund: number;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  cashReceived: string;
  cardTotal: number;
  mfsTotal: number;
  onDiscountTypeChange: (value: DiscountType) => void;
  onDiscountAmountChange: (value: string) => void;
  onTotalReceivedChange: (value: string) => void;
  onCustomerPhoneChange: (value: string) => void;
  onMethodChange: (method: PaymentMethod) => void;
  onCashReceivedChange: (value: string) => void;
}

function CheckoutSummary({
  totalDue,
  discountType,
  discountAmount,
  discountDisabled,
  totalReceived,
  refund,
  customerPhone,
  paymentMethod,
  cashReceived,
  cardTotal,
  mfsTotal,
  onDiscountTypeChange,
  onDiscountAmountChange,
  onTotalReceivedChange,
  onCustomerPhoneChange,
  onMethodChange,
  onCashReceivedChange,
}: CheckoutSummaryProps) {

  return (
    <aside className="
      flex
      min-h-0
      min-w-0
      flex-col
      overflow-hidden
      border
      border-[#DDE5DF]
      bg-white
    ">

      <div className="
        min-h-0
        flex-1
        overflow-y-auto
        p-[clamp(6px,0.8vw,12px)]
      ">


        {/* TOTAL PAYABLE */}

        <div className="
          rounded-md
          bg-[#10673E]
          px-3
          py-2.5
          text-white
        ">

          <div className="
            flex
            items-center
            justify-between
            text-[10px]
            font-medium
            text-white/60
          ">

            <span>
              TOTAL PAYABLE
            </span>

            <span>
              BDT
            </span>

          </div>

          <div className="
            mt-0.5
            text-right
            text-3xl
            font-bold
            leading-tight
            tracking-tight
            tabular-nums
          ">
            {totalDue.toFixed(2)}
          </div>

        </div>


        {/* SUMMARY FIELDS */}

        <div className="
          mt-2
          space-y-1.5
        ">

          <SidebarField label="Discount Type">

            <select
              value={discountType}
              disabled={discountDisabled}
              onChange={(e) =>
                onDiscountTypeChange(
                  e.target.value as DiscountType
                )
              }
              className={`
                ${smallInputClass}
                disabled:cursor-not-allowed
                disabled:bg-[#F3F4F2]
                disabled:text-[#9AA29C]
              `}
            >
              <option value="none">
                No Discount
              </option>

              <option value="percent">
                Percentage (%)
              </option>

              <option value="fixed">
                Fixed Amount
              </option>

            </select>

          </SidebarField>


          <SidebarField label="Discount Amount">

            <input
              type="number"
              min={0}
              value={discountAmount}
              disabled={
                discountDisabled ||
                discountType === "none"
              }
              onChange={(e) =>
                onDiscountAmountChange(
                  e.target.value
                )
              }
              placeholder="0.00"
              className={`
                ${smallInputClass}
                disabled:cursor-not-allowed
                disabled:bg-[#F3F4F2]
                disabled:text-[#9AA29C]
              `}
            />

          </SidebarField>

          {discountDisabled && (
            <p className="
              text-[10px]
              font-medium
              leading-snug
              text-[#B84A4A]
            ">
              Discount is available only when a
              normal voucher is added as well.
            </p>
          )}


          <SidebarField label="Total Due">

            <input
              readOnly
              value={totalDue.toFixed(2)}
              className={`
                ${readOnlyInputClass}
                text-[#10673E]
              `}
            />

          </SidebarField>


          <SidebarField label="Total Received">

            <input
              type="number"
              min={0}
              value={totalReceived}
              onChange={(e) =>
                onTotalReceivedChange(
                  e.target.value
                )
              }
              placeholder="0.00"
              className={smallInputClass}
            />

          </SidebarField>


          <SidebarField label="Refund">

            <input
              readOnly
              value={refund.toFixed(2)}
              className={`
                ${readOnlyInputClass}
                font-semibold
                text-[#B84A4A]
              `}
            />

          </SidebarField>


          {cardTotal > 0 && (

            <SidebarField label="Card Amount">

              <input
                readOnly
                value={cardTotal.toFixed(2)}
                className={`
                  ${readOnlyInputClass}
                  text-[#10673E]
                `}
              />

            </SidebarField>

          )}


          {mfsTotal > 0 && (

            <SidebarField label="Mobile Amount">

              <input
                readOnly
                value={mfsTotal.toFixed(2)}
                className={`
                  ${readOnlyInputClass}
                  text-[#10673E]
                `}
              />

            </SidebarField>

          )}


          <SidebarField label="Customer Phone *">

            <input
              type="tel"
              value={customerPhone}
              onChange={(e) =>
                onCustomerPhoneChange(
                  e.target.value
                    .replace(/\D/g, "")
                    .slice(0, 11)
                )
              }
              inputMode="numeric"
              maxLength={11}
              placeholder="11 digit phone number"
              className={smallInputClass}
            />

          </SidebarField>

        </div>


        {/* PAYMENT METHOD */}

        <div className="mt-2">

          <p className="
            mb-2
            text-[10px]
            font-semibold
            uppercase
            tracking-wide
            text-[#8A938B]
          ">
            Payment Method
          </p>

          <div className="
            grid
            grid-cols-3
            gap-1.5
          ">

            <MethodToggle
              icon={<Banknote size={13} />}
              label="Cash"
              active={paymentMethod === "cash"}
              onClick={() =>
                onMethodChange("cash")
              }
            />

            <MethodToggle
              icon={<CreditCard size={13} />}
              label="Card"
              active={paymentMethod === "card"}
              onClick={() =>
                onMethodChange("card")
              }
            />

            <MethodToggle
              icon={<Smartphone size={13} />}
              label="Mobile"
              active={paymentMethod === "mobile"}
              onClick={() =>
                onMethodChange("mobile")
              }
            />

          </div>

        </div>


        {/* CONDITIONAL CASH RECEIVED */}

        {paymentMethod === "cash" && (

          <div className="mt-2">

            <CompactField label="Cash Received">

              <input
                type="number"
                min={0}
                value={cashReceived}
                onChange={(e) =>
                  onCashReceivedChange(
                    e.target.value
                  )
                }
                placeholder="0.00"
                className="
                  h-9
                  w-full
                  rounded-md
                  border
                  border-[#B8C4B4]
                  bg-[#F1F8F3]
                  px-2.5
                  text-right
                  text-sm
                  font-semibold
                  tabular-nums
                  text-[#10673E]
                  outline-none
                  focus:border-[#0E9351]
                  focus:ring-2
                  focus:ring-[#0E9351]/15
                "
              />

            </CompactField>

          </div>

        )}

      </div>

    </aside>
  );
}


// ======================================================
// ACTION BUTTON
// ======================================================

interface ActionButtonProps {
  icon: ReactNode;
  text: string;
  primary?: boolean;
  onClick: () => void;
}

function ActionButton({
  icon,
  text,
  primary = false,
  onClick,
}: ActionButtonProps) {

  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? primaryButtonClass
          : secondaryButtonClass
      }
    >
      {icon}
      {text}
    </button>
  );
}


// ======================================================
// VOUCHER ENTRY (MAIN)
// ======================================================

function VoucherEntry() {

  const { user } = useAuth();

  // ====================================================
  // VOUCHER FORM STATE
  // ====================================================

  const [serialInput, setSerialInput] =
    useState("");

  /* Defaults to tomorrow: a voucher may never expire today. */
  const [expireDateInput, setExpireDateInput] =
    useState(minExpireDateValue());

  const [nextId, setNextId] = useState(1);

  /* Voucher picked from the available-for-sale modal: its row id is sent
     with the sale detail. A typed serial has no id, so it goes as 0. */
  const [selectedVoucher, setSelectedVoucher] =
    useState<{
      serial: string;
      voucherInDetailId: number;
      voucherType: string;
    } | null>(null);


  // ====================================================
  // ITEMS STATE
  // ====================================================

  const [items, setItems] =
    useState<VoucherItem[]>([]);


  // ====================================================
  // CHECKOUT STATE
  // ====================================================

  const [discountType, setDiscountType] =
    useState<DiscountType>("none");

  const [discountAmount, setDiscountAmount] =
    useState("");

  const [totalReceived, setTotalReceived] =
    useState("");

  const [customerPhone, setCustomerPhone] =
    useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cash");

  const [cashReceived, setCashReceived] =
    useState("");


  // ====================================================
  // UI STATE
  // ====================================================

  const [toast, setToast] =
    useState<{
      message: string;
      type: "success" | "error";
    } | null>(null);

  const [isAdding, setIsAdding] =
    useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [cardEntries, setCardEntries] =
    useState<ChannelPaymentEntry[]>([]);

  const [mfsEntries, setMfsEntries] =
    useState<ChannelPaymentEntry[]>([]);

  const [isCardModalOpen, setIsCardModalOpen] =
    useState(false);

  const [isMfsModalOpen, setIsMfsModalOpen] =
    useState(false);

  const [isVoucherSearchOpen, setIsVoucherSearchOpen] =
    useState(false);


  // ====================================================
  // ADD VOUCHER
  // ====================================================

  const handleAddVoucher = async () => {

    const serial = serialInput.trim();

    if (!serial) {
      showToast(
        "Enter a voucher serial first",
        "error"
      );
      return;
    }

    /* A typed date can bypass the picker's min, so check it here too:
       today and earlier are not usable expiries. */
    if (expireDateInput && expireDateInput <= inputDateValue(new Date())) {
      showToast(
        "Expire date must be after today",
        "error"
      );
      return;
    }

    if (isAdding) {
      return;
    }

    setIsAdding(true);

    try {
      const result = await validateVoucher(serial);

      if (!result.isValid) {
        showToast(
          "Invalid or already used voucher",
          "error"
        );
        return;
      }

      /* voucherAmount is the voucher's value; keep the default price
         only when the API omits the amount. */
      const amount = Number.isFinite(result.voucherAmount)
        ? result.voucherAmount
        : VOUCHER_DEFAULT_PRICE;

      /* An untouched date field means tomorrow. */
      const expireDate = toIsoExpireDate(
        expireDateInput || minExpireDateValue()
      );

      setItems((previousItems) => [
        ...previousItems,
        {
          id: nextId,
          voucherInDetailId:
            selectedVoucher?.serial === serial
              ? selectedVoucher.voucherInDetailId
              : 0,
          voucherType:
            result.voucherType ||
            (selectedVoucher?.serial === serial
              ? selectedVoucher.voucherType
              : ""),
          serial,
          expireDate,
          qty: 1,
          amount,
        },
      ]);

      setNextId((id) => id + 1);
      setSerialInput("");
      setExpireDateInput(minExpireDateValue());
      setSelectedVoucher(null);

      showToast(
        "Voucher added",
        "success"
      );
    } catch (error) {
      console.error("Voucher validation error:", error);
      showToast(
        "Unable to validate voucher",
        "error"
      );
    } finally {
      setIsAdding(false);
    }
  };


  // ====================================================
  // ITEM MUTATIONS
  // ====================================================

  const handleRemove = (id: number) => {

    setItems((previousItems) =>
      previousItems.filter(
        (item) => item.id !== id
      )
    );
  };


  // ====================================================
  // CALCULATIONS
  // ====================================================

  const grossTotal = items.reduce(
    (total, item) =>
      total + item.qty * item.amount,
    0
  );

  /* Discount is blocked only when every voucher in the table is a
     Reward / WD voucher; one normal voucher keeps it available. */
  const isDiscountDisabled =
    items.length > 0 &&
    items.every((item) =>
      isDiscountBlockedVoucherType(item.voucherType)
    );

  const appliedDiscountType: DiscountType =
    isDiscountDisabled ? "none" : discountType;

  const discountValue =
    appliedDiscountType === "percent"
      ? (grossTotal *
          (Number(discountAmount) || 0)) /
        100
      : appliedDiscountType === "fixed"
        ? Math.min(
            grossTotal,
            Number(discountAmount) || 0
          )
        : 0;

  const totalDue = Math.max(
    0,
    grossTotal - discountValue
  );

  /* Card / MFS entries come from the same modals Sale Entry uses. */
  const cardTotal = cardEntries.reduce(
    (sum, entry) => sum + entry.amount,
    0
  );

  const mfsTotal = mfsEntries.reduce(
    (sum, entry) => sum + entry.amount,
    0
  );

  const received =
    (Number(totalReceived) || 0) +
    cardTotal +
    mfsTotal;

  const refund = Math.max(
    0,
    received - totalDue
  );


  // ====================================================
  // CASH / TOTAL RECEIVED SYNC
  // ====================================================

  const handleCashReceivedChange = (
    value: string
  ) => {

    setCashReceived(value);

    if (paymentMethod === "cash") {
      setTotalReceived(value);
    }
  };

  const handleTotalReceivedChange = (
    value: string
  ) => {

    setTotalReceived(value);

    if (paymentMethod === "cash") {
      setCashReceived(value);
    }
  };

  const handleMethodChange = (
    method: PaymentMethod
  ) => {

    setPaymentMethod(method);

    if (method === "cash") {
      setCashReceived(totalReceived);
    }

    /* Card / Mobile open the same modals as Sale Entry. */
    if (method === "card") {
      setIsCardModalOpen(true);
    }

    if (method === "mobile") {
      setIsMfsModalOpen(true);
    }
  };


  // ====================================================
  // TOAST
  // ====================================================

  const showToast = useCallback(
    (
      message: string,
      type: "success" | "error"
    ) => {

      setToast({ message, type });

      window.setTimeout(() => {
        setToast(null);
      }, 2600);
    },
    []
  );


  // ====================================================
  // SAVE
  // ====================================================

  const handleSave = useCallback(async () => {

    if (items.length === 0) {
      showToast(
        "No vouchers added to save",
        "error"
      );
      return;
    }

    if (!customerPhone.trim()) {
      showToast(
        "Customer phone number is required",
        "error"
      );
      return;
    }

    if (customerPhone.trim().replace(/\D/g, "").length !== 11) {
      showToast(
        "Customer phone number must be 11 digits",
        "error"
      );
      return;
    }

    if (isSaving) {
      return;
    }

    setIsSaving(true);

    const totalQty = items.reduce(
      (sum, item) => sum + item.qty,
      0
    );

    /* One payment row per channel that was used; channel ids: Cash 1,
       MFS 2, Card 3, POS Machine 4. */
    const paymentRows: VoucherSalePayload["payments"] = [];

    const addPaymentRow = (
      channelId: number,
      channelOptionId: number,
      paidAmt: number,
      refNo = ""
    ) => {
      paymentRows.push({
        channelId,
        channelOptionId,
        paidAmt: r2(paidAmt),
        refNo,
      });
    };

    const cashPaid =
      paymentMethod === "cash"
        ? Number(cashReceived) || 0
        : 0;

    if (cashPaid > 0) {
      /* Cash posts with channel option 1. */
      addPaymentRow(
        PAYMENT_CHANNEL_IDS.cash,
        1,
        cashPaid
      );
    }

    /* A card payment posts as one POS-machine row when the modal recorded
       the machine, otherwise as a plain card row. */
    cardEntries.forEach((entry) => {
      const posMachineId = entry.posMachineId ?? 0;

      if (posMachineId > 0) {
        addPaymentRow(
          PAYMENT_CHANNEL_IDS.posMachine,
          posMachineId,
          entry.amount,
          entry.refNo ?? ""
        );
        return;
      }

      addPaymentRow(
        PAYMENT_CHANNEL_IDS.card,
        entry.channelOptionId,
        entry.amount,
        entry.refNo ?? ""
      );
    });

    mfsEntries.forEach((entry) =>
      addPaymentRow(
        PAYMENT_CHANNEL_IDS.mfs,
        entry.channelOptionId,
        entry.amount,
        entry.refNo ?? ""
      )
    );

    /* Keep the array non-empty even for a zero payment. */
    if (paymentRows.length === 0) {
      addPaymentRow(PAYMENT_CHANNEL_IDS.cash, 1, 0);
    }

    const payload: VoucherSalePayload = {
      master: {
        branchId: user?.branchId ?? 0,
        counterId: user?.counterId ?? 0,
        customerContact: customerPhone.trim(),
        totalQty,
        totalProdPrice: r2(grossTotal),
        discountId: 0,
        discountPercent:
          appliedDiscountType === "percent"
            ? Number(discountAmount) || 0
            : 0,
        discountAmt: r2(discountValue),
        adjustmentAmt: 0,
        priceAftrDiscount: r2(totalDue),
        vatBfrDiscount: 0,
        vatAftrDiscount: 0,
        returnAmt: 0,
        totalPayableAmt: r2(totalDue),
        totalPaid: r2(received),
        changeAmt: r2(refund),
      },
      details: items.map((item) => ({
        voucherInDetailId: item.voucherInDetailId ?? 0,
        voucherSerial: item.serial,
        voucherAmount: item.amount,
        expireDate: item.expireDate,
      })),
      payments: paymentRows,
    };

    try {
      const result = await createVoucherSale(payload);

      if (result?.success === false) {
        showToast(
          result.message ||
            "The voucher sale could not be saved.",
          "error"
        );
        return;
      }

      /* Reset the table, form and checkout state. */
      setItems([]);
      setNextId(1);
      setSerialInput("");
      setExpireDateInput("");
      setDiscountType("none");
      setDiscountAmount("");
      setTotalReceived("");
      setCustomerPhone("");
      setPaymentMethod("cash");
      setCashReceived("");
      setSelectedVoucher(null);
      setCardEntries([]);
      setMfsEntries([]);
      setIsCardModalOpen(false);
      setIsMfsModalOpen(false);

      showToast(
        `Sale saved — ${totalDue.toFixed(2)} BDT`,
        "success"
      );
    } catch (error) {
      console.error("Save voucher sale error:", error);
      showToast(
        "Unable to save the voucher sale",
        "error"
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    items,
    isSaving,
    user,
    customerPhone,
    grossTotal,
    discountType,
    appliedDiscountType,
    discountAmount,
    discountValue,
    totalDue,
    received,
    refund,
    paymentMethod,
    cashReceived,
    cardEntries,
    mfsEntries,
    showToast,
  ]);


  // ====================================================
  // F2 KEYBOARD SHORTCUT
  // ====================================================

  useEffect(() => {

    const onKeyDown = (event: KeyboardEvent) => {

      if (event.key === "F2") {
        event.preventDefault();
        handleSave();
      }
    };

    window.addEventListener(
      "keydown",
      onKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        onKeyDown
      );
    };
  }, [handleSave]);


  // ====================================================
  // UI
  // ====================================================

  return (
    <div className="
      flex
      h-full
      min-h-0
      w-full
      flex-col
      overflow-hidden
      bg-[#F5F7F3]
      text-[#17231D]
    ">


      {/* ================================================= */}
      {/* TOP FORM ROW */}
      {/* ================================================= */}

      <section className="
        shrink-0
        border-b
        border-[#DDE5DF]
        bg-white
        p-[clamp(6px,0.8vw,12px)]
      ">

        <VoucherForm
          serial={serialInput}
          expireDate={expireDateInput}
          isAdding={isAdding}
          onSerialChange={setSerialInput}
          onExpireDateChange={
            setExpireDateInput
          }
          onAdd={handleAddVoucher}
        />

      </section>


      {/* ================================================= */}
      {/* MAIN AREA */}
      {/* ================================================= */}

      <div className="
        grid
        min-h-0
        min-w-0
        flex-1
        grid-cols-[minmax(0,1fr)_minmax(280px,min(22%,400px))]
        gap-[clamp(6px,0.8vw,12px)]
        overflow-hidden
      ">


        {/* ================================================= */}
        {/* LEFT PANEL — ITEMS TABLE */}
        {/* ================================================= */}

        <section className="
          flex
          min-h-0
          min-w-0
          flex-col
          overflow-hidden
          border
          border-[#DDE5DF]
          bg-white
        ">

          <VoucherTable
            items={items}
            onRemove={handleRemove}
          />

        </section>


        {/* ================================================= */}
        {/* RIGHT PANEL — CHECKOUT SUMMARY */}
        {/* ================================================= */}

        <CheckoutSummary
          totalDue={totalDue}
          discountType={appliedDiscountType}
          discountAmount={
            isDiscountDisabled
              ? ""
              : discountAmount
          }
          discountDisabled={
            isDiscountDisabled
          }
          totalReceived={totalReceived}
          refund={refund}
          customerPhone={customerPhone}
          paymentMethod={paymentMethod}
          cashReceived={cashReceived}
          cardTotal={cardTotal}
          mfsTotal={mfsTotal}
          onDiscountTypeChange={
            setDiscountType
          }
          onDiscountAmountChange={
            setDiscountAmount
          }
          onTotalReceivedChange={
            handleTotalReceivedChange
          }
          onCustomerPhoneChange={
            setCustomerPhone
          }
          onMethodChange={
            handleMethodChange
          }
          onCashReceivedChange={
            handleCashReceivedChange
          }
        />

      </div>


      {/* ================================================= */}
      {/* BOTTOM ACTION BAR */}
      {/* ================================================= */}

      <footer className="
        flex
        shrink-0
        items-center
        justify-end
        gap-1.5
        border-t
        border-[#DDE5DF]
        bg-white
        p-[clamp(6px,0.8vw,12px)]
      ">

        <ActionButton
          icon={<Printer size={13} />}
          text="Reprint"
          onClick={() =>
            showToast(
              "Reprint request sent",
              "success"
            )
          }
        />

        <ActionButton
          icon={<Search size={13} />}
          text="SEARCH"
          onClick={() =>
            setIsVoucherSearchOpen(true)
          }
        />

        <ActionButton
          icon={<Save size={13} />}
          text="Save [F2]"
          primary
          onClick={handleSave}
        />

      </footer>


      {/* ================================================= */}
      {/* PAYMENT MODALS (same as Sale Entry) */}
      {/* ================================================= */}

      <CardPaymentModal
        open={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        onCardEntriesChange={setCardEntries}
      />

      <MfsPaymentModal
        open={isMfsModalOpen}
        onClose={() => setIsMfsModalOpen(false)}
        onMfsEntriesChange={setMfsEntries}
      />


      {/* SEARCH — pick a voucher serial from the available list */}

      {isVoucherSearchOpen && (
        <VoucherSearchModal
          onClose={() =>
            setIsVoucherSearchOpen(false)
          }
          onSelect={(voucher) => {
            setSerialInput(voucher.voucherSerial);
            setSelectedVoucher({
              serial: voucher.voucherSerial,
              voucherInDetailId:
                voucher.voucherInDetailId ?? 0,
              voucherType: voucher.voucherType ?? "",
            });
            setIsVoucherSearchOpen(false);
          }}
        />
      )}


      {/* ================================================= */}
      {/* TOAST */}
      {/* ================================================= */}

      {toast && (
        <div className="
          fixed
          bottom-16
          left-1/2
          z-50
          flex
          -translate-x-1/2
          items-center
          gap-2
          rounded-md
          border
          border-[#DDE5DF]
          bg-[#10673E]
          px-4
          py-2.5
          text-xs
          font-semibold
          text-white
          shadow-lg
        ">

          {toast.type === "success" ? (
            <CheckCircle2
              size={15}
              className="text-[#8FBF7F]"
            />
          ) : (
            <CircleAlert
              size={15}
              className="text-[#F08080]"
            />
          )}

          {toast.message}

        </div>
      )}

    </div>
  );
}

export default VoucherEntry;
