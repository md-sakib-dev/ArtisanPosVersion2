import {
  AlertTriangle,
  Scan,
  Package,
  Hash,
  Plus,
  Phone,
  Settings,
  Percent,
  Printer,
  FileText,
  ArrowLeftRight,
  Play,
  Pause,
  Save,
  CreditCard,
  Smartphone,
  Receipt,
  Ticket,
  Gift,
  Trash2,
  Maximize2,
  Minimize2,
  Loader2,
  RefreshCw,
  X,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import logo from "../../assets/logo.png"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { getProductByBarcode } from "../../api/productApi";
import { Link } from "react-router-dom";
import type { MasterProduct } from "../../types/product";
import CardPaymentModal from "../../components/CardPaymentModal";
import MfsPaymentModal from "../../components/MfsPaymentModal";
import SlipPaymentModal from "../../components/SlipPaymentModal";
import VoucherPaymentModal from "../../components/VoucherPaymentModal";
import CustomerInfoModal from "../../components/CustomerInfoModal";
import ExchangeModal from "../../components/ExchangeModal";
import ResumeInvoiceModal from "../../components/ResumeInvoiceModal";
import BillReceipt, {
  CreditSlipPrintReceipt,
} from "../../components/BillReceipt";
import type { CreditSlipData } from "../../components/CreditSlipSheet";
import {
  DEFAULT_STORE_INFO,
  formatCreditSlipDate,
  formatReceiptDate,
  type BillItem,
  type BillSaleData,
} from "../../utils/billReceipt";
import {
  PAYMENT_CHANNEL_IDS,
  isDiscountBlockedVoucherType,
  type ChannelPaymentEntry,
} from "../../types/payment";
import {
  getCustomerByPhone,
  type RegularSaleCustomer,
} from "../../api/customerApi";
import {
  createRegularSale,
  postTempSalesInfo,
  deleteTempSalesInfo,
  getTempSalesInfo,
  type RegularSaleDetailDto,
  type RegularSalePayload,
  type RegularSalePaymentDto,  createPausedSale,
  type PausedSalePayload,
  type PausedInvoiceDetailDto,
  type PausedInvoiceListItemDto,
  type TempSalesItemDto,
  getReprintInvoice,
  getReprintSlip,
} from "../../api/regularSaleApi";
import {
  extractDiscountList,
  getDiscounts,
  type DiscountRecord,
} from "../../api/discountApi";
import { classifyApiError } from "../../api/apiError";
import {
  getTransactionChannelOptions,
  toChannelDropdownOptions,
  type TransactionChannelOption,
} from "../../api/transactionChannelApi";
import { checkEmployeeId } from "../../api/userApi";
import { useAuth } from "../../contexts/AuthContext";

// ======================================================
// TYPES
// ======================================================


interface CartProduct extends MasterProduct {
  qty: number;
  spCode: string;
}

// ======================================================
// SAMPLE PRODUCTS
// ======================================================



// ======================================================
// REUSABLE STYLES
// ======================================================

// const inputClass = `
//   h-9
//   w-full
//   rounded-md
//   border
//   border-[#DDE5DF]
//   bg-white
//   px-3
//   text-sm
//   text-[#17231D]
//   outline-none
//   transition
//   placeholder:text-[#9AA29C]
//   focus:border-[#0E9351]
//   focus:ring-2
//   focus:ring-[#0E9351]/15
// `;

const smallInputClass = `
  h-8
  w-full
  rounded-md
  border
  border-[#DDE5DF]
  bg-white
  px-2.5
  text-sm
  text-[#17231D]
  outline-none
  transition
  focus:border-[#0E9351]
  focus:ring-2
  focus:ring-[#0E9351]/15
`;
// const smallAdjnputClass = `
//   h-8
//   w-32
//   rounded-md
//   border
//   border-[#DDE5DF]
//   bg-white
//   px-2.5
//   text-sm
//   text-[#17231D]
//   outline-none
//   transition
//   focus:border-[#0E9351]
//   focus:ring-2
//   focus:ring-[#0E9351]/15
// `;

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
  text-sm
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
  text-sm
  font-semibold
  text-white
  transition
  hover:bg-[#10673E]
  active:scale-[0.98]
`;

/* Stock, lookup and temp-sale warnings clear themselves after 2s. */
const WARNING_AUTO_DISMISS_MS = 2000;

// ======================================================
// PAYMENT MODAL
// ======================================================

interface PaymentModalProps {
  open: boolean;
  title: string;
  amount: number;
  setAmount: (amount: number) => void;
  onClose: () => void;
}

function PaymentModal({
  open,
  title,
  amount,
  setAmount,
  onClose,
}: PaymentModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="
      fixed
      inset-0
      z-50
      flex
      items-center
      justify-center
      bg-black/40
      p-4
      backdrop-blur-[2px]
    "
    >
      <div
        className="
        w-full
        max-w-md
        overflow-hidden
        rounded-xl
        border
        border-[#DDE5DF]
        bg-white
        shadow-2xl
      "
      >
        <div
          className="
          flex
          items-center
          justify-between
          border-b
          border-[#E6EAE3]
          px-5
          py-4
        "
        >
          <div>
            <p
              className="
              text-sm
              font-semibold
              uppercase
              tracking-wider
              text-[#66736B]
            "
            >
              Payment
            </p>

            <h2
              className="
              mt-0.5
              text-lg
              font-semibold
              text-[#17231D]
            "
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="
              rounded-md
              p-1.5
              text-[#66736B]
              transition
              hover:bg-[#F1F8F3]
              hover:text-[#10673E]
            "
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-5">
          <label
            className="
            mb-2
            block
            text-sm
            font-medium
            text-[#66736B]
          "
          >
            Amount
          </label>

          <input
            autoFocus
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="
              h-11
              w-full
              rounded-md
              border
              border-[#DDE5DF]
              px-3
              text-lg
              font-semibold
              text-[#17231D]
              outline-none
              focus:border-[#0E9351]
              focus:ring-2
              focus:ring-[#0E9351]/15
            "
          />

          <div
            className="
            mt-5
            flex
            justify-end
            gap-2
          "
          >
            <button
              type="button"
              onClick={onClose}
              className={secondaryButtonClass}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onClose}
              className={primaryButtonClass}
            >
              Add Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// BILL HELPERS
// ======================================================

/* The save response may carry an invoice number in one of a few keys. */
const readInvoiceNo = (data: unknown): string | null => {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    const value =
      record.invoiceNo ?? record.invoiceNumber ?? record.invoiceID;

    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value);
    }
  }

  return null;
};

/* Fallback: digits built from branch, counter and the sale timestamp. */
const buildFallbackInvoiceNo = (
  branchId: number,
  counterId: number,
  when: Date,
): string => {
  const stamp = [
    String(when.getFullYear()).slice(-2),
    String(when.getMonth() + 1).padStart(2, "0"),
    String(when.getDate()).padStart(2, "0"),
    String(when.getHours()).padStart(2, "0"),
    String(when.getMinutes()).padStart(2, "0"),
    String(when.getSeconds()).padStart(2, "0"),
  ].join("");

  return `${branchId}${String(counterId).padStart(2, "0")}${stamp}`;
};

/* Channel names used when a reprint response carries no channelName. */
const REPRINT_CHANNEL_NAMES: Record<number, string> = {
  1: "Cash",
  2: "MFS",
  3: "Card",
  4: "Card",
  5: "Voucher",
  6: "Slip",
};

/* Cash is held as typed text so the field is never rewritten mid-entry.
   Only digits and a single decimal point are accepted. */
const sanitizeCashInput = (value: string): string => {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");

  if (firstDot === -1) {
    return cleaned;
  }

  return (
    cleaned.slice(0, firstDot + 1) +
    cleaned.slice(firstDot + 1).replace(/\./g, "")
  );
};

// ======================================================
// DISCOUNT / TEMP-SALE HELPERS
// ======================================================

const round2 = (value: number): number => Math.round(value * 100) / 100;

/* A discount from GET /api/Discounts applies only while it is active and
   today falls inside its start/end window. */
const isDiscountUsableNow = (record: DiscountRecord): boolean => {
  if (record.activeSts !== 1) {
    return false;
  }

  const now = Date.now();
  const start = record.startDate ? new Date(record.startDate).getTime() : NaN;

  if (!Number.isNaN(start) && start > now) {
    return false;
  }

  const end = record.endDate ? new Date(record.endDate).getTime() : NaN;

  if (!Number.isNaN(end) && end < now) {
    return false;
  }

  return true;
};

/* Label shown in the Discount select: name plus the value it carries. */
const formatDiscountOption = (record: DiscountRecord): string => {
  const label =
    record.discountName ||
    record.discountCode ||
    "Discount " + record.discountId;

  const value =
    String(record.discountType ?? "").toUpperCase() === "FIXED"
      ? "BDT " + record.discountValue
      : record.discountValue + "%";

  return label + " (" + value + ")";
};

/* Amount taken off the basket: a discount picked from the API wins over the
   customer's verified percentage. minimumSaleAmount gates the discount and
   maximumDiscountAmount (0 = no cap) limits it. */
const computeDiscountAmount = (
  baseAmount: number,
  customerPercent: number,
  record: DiscountRecord | null,
): number => {
  if (baseAmount <= 0) {
    return 0;
  }

  if (!record) {
    return round2((baseAmount * (Number(customerPercent) || 0)) / 100);
  }

  if (baseAmount < (Number(record.minimumSaleAmount) || 0)) {
    return 0;
  }

  const cap =
    Number(record.maximumDiscountAmount) > 0
      ? Number(record.maximumDiscountAmount)
      : Number.POSITIVE_INFINITY;

  const raw =
    String(record.discountType ?? "").toUpperCase() === "FIXED"
      ? Number(record.discountValue) || 0
      : (baseAmount * (Number(record.discountValue) || 0)) / 100;

  return round2(Math.max(0, Math.min(raw, cap, baseAmount)));
};

/* The temp table refuses a product that is already on this counter. A repeat
   scan of the same product is normal at the till, so that reply is not shown
   as a sync warning. */
const isDuplicateTempSaleMessage = (message: string): boolean =>
  /already\s+exist/i.test(message);

/* The temp table stores one row per scan, so the same product can arrive more
   than once. The till keeps a single line per product with a summed qty. */
const mergeTempSaleRows = (rows: TempSalesItemDto[]): CartProduct[] => {
  const merged = new Map<string, CartProduct>();

  rows.forEach((row) => {
    const key = row.productId > 0 ? String(row.productId) : row.barcode;
    const existing = merged.get(key);

    if (existing) {
      existing.qty += Number(row.qty) || 0;
      return;
    }

    merged.set(key, {
      id: row.productId,
      barcode: row.barcode,
      prodName: row.fullName || row.shortName,
      group: "",
      type: "",
      category: null,
      style: null,
      brandName: "",
      size: "",
      color: null,
      unitPrice: row.salesPrice,
      disc: Number(row.discountPercent) || 0,
      vat: row.vatPercent,
      vatCategoryId: row.vatCategoryId ?? 0,
      productDescription: "",
      qty: Number(row.qty) || 0,
      spCode: "",
      allowInvoiceDiscount: row.allowInvoiceDiscount,
    });
  });

  return [...merged.values()];
};

// ======================================================
// SALE ENTRY
// ======================================================

function SaleEntry() {
  // ====================================================
  // PRODUCT INPUT
  // ====================================================
  const { user } = useAuth();
  const myBranchId = user?.branchId ?? 0;
  const counterId = user?.counterId ?? 0;
  const [barcodeInput, setBarcodeInput] = useState("");

  /* Focus targets for the POS keyboard shortcuts (F2 / F4 / F7 / F8 / F9). */
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const cashInputRef = useRef<HTMLInputElement>(null);

  const [spCodeInput, setSpCodeInput] = useState("");

  const [qtyInput, setQtyInput] = useState<number>(1);

  const [isSpEnabled, setIsSpEnabled] = useState(false);

  // ====================================================
  // CUSTOMER
  // ====================================================

  const [phoneNumber, setPhoneNumber] = useState("");

  // ====================================================
  // DISCOUNT
  // ====================================================

  const [invoiceDiscount, setInvoiceDiscount] = useState<number>(0);

  /* Invoice discount picked from GET /api/Discounts (0 = none). */
  const [selectedDiscountId, setSelectedDiscountId] = useState<number>(0);
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([]);
  /* The dropdown starts in its loading state: it fetches on mount. */
  const [isDiscountsLoading, setIsDiscountsLoading] = useState(true);
  const [discountsError, setDiscountsError] = useState<string | null>(null);

  /* Kept as the raw text the cashier typed so "455." survives mid-entry;
     the totals parse it with Number(). */
  const [adjustment, setAdjustment] = useState<string>("");
  const [excAmount, setExcAmount] = useState<number>(0);
  /* VAT of the exchanged return, taken off the sale's VAT. */
  const [excVatAmount, setExcVatAmount] = useState<number>(0);
  /* Return request number of the credited exchange — sent with the sale. */
  const [exchangeReturnRequestNo, setExchangeReturnRequestNo] =
    useState<string>("");
  /* Redeem reference number the exchanged return came from — sent with the
     sale, blank when the exchange carries none. */
  const [exchangeRedeemReferenceNo, setExchangeRedeemReferenceNo] =
    useState<string>("");
  const [isExchangeOpen, setIsExchangeOpen] = useState(false);
  /* Bumped when the till is cleared so the Exchange modal drops the return it
     had loaded for the finished sale. */
  const [exchangeResetKey, setExchangeResetKey] = useState(0);

  // ====================================================
  // CART
  // ====================================================

  const [products, setProducts] = useState<CartProduct[]>([]);

  // ====================================================
  // PAYMENTS
  // ====================================================

  /* Cash is typed into a buffer first — the totals only pick it up once the
     cashier presses Enter (or leaves the field). */
  const [cashInput, setCashInput] = useState<string>("");
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [refundType, setRefundType] = useState<string>("Cash");

  /* Gift sale: the bill is printed twice — the normal copy plus one with
     every amount left blank. */
  const [isGiftBill, setIsGiftBill] = useState(false);

  const [isCardPaymentModalOpen, setIsCardPaymentModalOpen] = useState(false);



  const [walletAmount, setWalletAmount] = useState<number>(0);

  // ====================================================
  // PAYMENT MODALS
  // ====================================================

  /* Per-entry payment summaries from each modal (amount + channel option). */
  const [cardEntries, setCardEntries] = useState<ChannelPaymentEntry[]>([]);

  const [isMfsPaymentModalOpen, setIsMfsPaymentModalOpen] = useState(false);
  const [mfsEntries, setMfsEntries] = useState<ChannelPaymentEntry[]>([]);

  const [isSlipPaymentModalOpen, setIsSlipPaymentModalOpen] = useState(false);
  const [slipEntries, setSlipEntries] = useState<ChannelPaymentEntry[]>([]);

  const [isVoucherPaymentModalOpen, setIsVoucherPaymentModalOpen] = useState(false);
  const [voucherEntries, setVoucherEntries] = useState<ChannelPaymentEntry[]>([]);

  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [mfsModalResetKey, setMfsModalResetKey] = useState(0);

  /* Every payment type (Cash / MFS / Card / POS Machine / Voucher / Slip),
     loaded once with the screen. Each payment modal fills its dropdowns
     from here by channel id — no extra request per modal. */
  const [transactionChannelOptions, setTransactionChannelOptions] = useState<
    TransactionChannelOption[]
  >([]);

  // ====================================================
  // SAVE (POST /api/RegularSales)
  // ====================================================

  const [isSaving, setIsSaving] = useState(false);
  const [isPausing, setIsPausing] = useState(false);
  const [isReprinting, setIsReprinting] = useState(false);

  /* Ref Slip reprint: the slip pulled from the API, printed on its own. */
  const [isPrintingSlip, setIsPrintingSlip] = useState(false);
  const [slipPrint, setSlipPrint] = useState<CreditSlipData | null>(null);

  /* Set when the temp-sale sync of a scanned line failed. */
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  /* Temp table restore: visible while fetching and when it fails, so a slow
     or broken load never leaves the cashier staring at a blank till. */
  const [isTempLoading, setIsTempLoading] = useState(false);
  const [tempLoadError, setTempLoadError] = useState<string | null>(null);
  /* Progress text while a resumed invoice is pushed through the temp table. */
  const [tempLoadLabel, setTempLoadLabel] = useState<string | null>(null);
  const tempLoadAttemptRef = useRef(0);
  /* Set once the cashier starts a sale on this till — a late temp response
     must not overwrite what they have already scanned. */
  const cartTouchedRef = useRef(false);

  /* Inline success/error notice shown beside the Save button. */
  const [saveNotice, setSaveNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
const [warning, setWarning] = useState<{
  type:"warning";
  message: string;
} | null>(null);
  /* Change due to the customer, surfaced in a modal after a successful save. */
  const [changeModal, setChangeModal] = useState<{
    amount: number;
    type: string;
    refNo: string;
  } | null>(null);

  /* Printable bill snapshot shown (and auto-printed) after a sale. */
  const [billData, setBillData] = useState<{
    sale: BillSaleData;
    items: BillItem[];
    giftCopy: boolean;
    /* Print only the gift sheet, no normal bill (Gift Bill reprint). */
    giftOnly?: boolean;
    /* A reprint prints who created the invoice, not the till's user. */
    cashierName?: string;
  } | null>(null);

  /* CS No — reference number used when the change is paid by slip. */
  const [changeRefNo, setChangeRefNo] = useState("");

  /* Refund credit slip, printed after the bill whenever a CS No is given. */
  const [slipData, setSlipData] = useState<CreditSlipData | null>(null);

  const [isCustomerInfoOpen, setIsCustomerInfoOpen] = useState(false);

  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);

  const [customerInfo, setCustomerInfo] =
    useState<RegularSaleCustomer | null>(null);
  const [isCustomerLoading, setIsCustomerLoading] = useState(false);

  // ====================================================
  // DELETE AUTHORIZATION
  // ====================================================

  const DELETE_PASSWORD = "1234";
  const [deleteAuthOpen, setDeleteAuthOpen] = useState(false);
  const [deleteProductId, setDeleteProductId] = useState<number | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState(false);

  // ====================================================
  // FULLSCREEN
  // ====================================================

  const [isFullScreen, setIsFullScreen] = useState(false);

  // ====================================================
  // ADD PRODUCT
  // ====================================================

  // useEffect(() => {
  //   const fetchProducts = async () => {
  //     try {
  //       const products = await getProducts();
  //       setMasterProducts(products);
  //     } catch (error) {
  //       console.error("Error fetching products:", error);
  //     }
  //   };

  //   fetchProducts();
  // }, []);

  // const handleAddProduct = () => {
  //   const foundProduct = masterProducts.find(
  //     (product) => product.barcode === barcodeInput.trim(),
  //   );

  //   if (!foundProduct) {
  //     setWarning({ type: "warning", message: "Product not found." });
  //     return;
  //   }

  //   const quantity = Number(qtyInput);

  //   if (quantity <= 0) {
  //     setWarning({ type: "warning", message: "Quantity must be greater than 0." });
  //     return;
  //   }

  //   setProducts((previousProducts) => {
  //     const existingIndex = previousProducts.findIndex(
  //       (product) => product.barcode === foundProduct.barcode,
  //     );

  //     if (existingIndex !== -1) {
  //       const updatedProducts = [...previousProducts];

  //       const existingProduct = updatedProducts[existingIndex];

  //       updatedProducts[existingIndex] = {
  //         ...existingProduct,
  //         qty: existingProduct.qty + quantity,
  //         spCode: spCodeInput || existingProduct.spCode,
  //       };

  //       return updatedProducts;
  //     }

  //     return [
  //       ...previousProducts,
  //       {
  //         ...foundProduct,
  //         qty: quantity,
  //         spCode: spCodeInput,
  //       },
  //     ];
  //   });

  //   setBarcodeInput("");
  //   setSpCodeInput("");
  //   setQtyInput(1);
  // };

  // ====================================================
  // DELETE PRODUCT
  // ====================================================
/* SP Code validation — GET /api/ApplicationUsers/check-employee-id/{employeeId}/{branchId}. */
const handleCheckEmployee = async (): Promise<boolean> => {
  const employeeId = spCodeInput.trim();

  if (!employeeId) {
    setWarning({
      type: "warning",
      message: "Employee ID is required when SP Code is enabled.",
    });
    return false;
  }

  if (!myBranchId) {
    setWarning({
      type: "warning",
      message: "Branch is missing \u2014 unable to validate the employee ID.",
    });
    return false;
  }

  try {
    const result = await checkEmployeeId(employeeId, myBranchId);

    /* The endpoint answers with the standard envelope; an explicit
       `data: false` counts as invalid too. */
    if (!result.success || result.data === false) {
      setWarning({
        type: "warning",
        message:
          result.message || `Employee ID "${employeeId}" is not valid.`,
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error("Employee ID check error:", error);
    setWarning({
      type: "warning",
      message:
        classifyApiError(error)?.message ??
        "Unable to validate the employee ID.",
    });
    return false;
  }
};

const handleAddProduct = async () => {
  const barcode = barcodeInput.trim();

  if (!barcode) {
    setWarning({
      type: "warning",
      message: "Please enter a barcode.",
    });
    return;
  }

  const quantity = Number(qtyInput);

  if (quantity <= 0) {
    setWarning({
      type: "warning",
      message: "Quantity must be greater than 0.",
    });
    return;
  }

  /* SP Code carries the salesperson's employee ID: it must be valid for this
     branch before the line can go into the cart. */
  if (isSpEnabled && !(await handleCheckEmployee())) {
    return;
  }

  try {
    const foundProduct = await getProductByBarcode(barcode);

    if (!foundProduct) {
      setWarning({
        type: "warning",
        message: "Product not found.",
      });
      return;
    }

    /* Stock gate: the quantity being added (plus whatever of this product
       is already on the till) must fit in the stockQuantity the barcode
       lookup returned. Anything over it is refused with a warning instead
       of overselling. */
    const stockQuantity = foundProduct.stockQuantity;

    const qtyAlreadyInCart = products
      .filter((product) => product.barcode === foundProduct.barcode)
      .reduce((total, product) => total + product.qty, 0);

    if (
      typeof stockQuantity === "number" &&
      qtyAlreadyInCart + quantity > stockQuantity
    ) {
      setWarning({
        type: "warning",
        message:
          qtyAlreadyInCart > 0
            ? `Quantity not sufficient \u2014 only ${stockQuantity} in stock and ${qtyAlreadyInCart} already in the cart.`
            : `Quantity not sufficient \u2014 only ${stockQuantity} in stock.`,
      });
      return;
    }

    /* Keep the backend's temp sale in sync with this add. A failure
       must not block the cashier: the line is still added locally and
       a dismissible warning is shown instead. */
    try {
      const syncResult = await postTempSalesInfo({
        branchId: user?.branchId ?? 0,
        counterId: user?.counterId ?? 0,
        userName: user?.username ?? "",
        productId: foundProduct.id,
        barcode: foundProduct.barcode,
        qty: quantity,
        customerContact: phoneNumber.trim(),
      });

      if (syncResult?.success === false) {
        setSyncWarning(
          isDuplicateTempSaleMessage(syncResult.message ?? "")
            ? null
            : syncResult.message || "Temp sale sync failed for this product.",
        );
      } else {
        setSyncWarning(null);
      }
    } catch (error) {
      console.error("Temp sales info error:", error);

      const message =
        classifyApiError(error)?.message ??
        "Temp sale sync failed for this product.";

      setSyncWarning(isDuplicateTempSaleMessage(message) ? null : message);
    }

    /* From here on the cart belongs to the cashier, not to the restore. */
    cartTouchedRef.current = true;

    setProducts((previousProducts) => {
      const existingIndex = previousProducts.findIndex(
        (product) => product.barcode === foundProduct.barcode,
      );

      if (existingIndex !== -1) {
        const updatedProducts = [...previousProducts];

        const existingProduct = updatedProducts[existingIndex];

        updatedProducts[existingIndex] = {
          ...existingProduct,
          qty: existingProduct.qty + quantity,
          spCode: spCodeInput || existingProduct.spCode,
        };

        return updatedProducts;
      }

      return [
        ...previousProducts,
        {
          ...foundProduct,
          qty: quantity,
          spCode: spCodeInput,
        },
      ];
    });

    setBarcodeInput("");
    setSpCodeInput("");
    setQtyInput(1);

    /* Ready for the next scan. */
    barcodeInputRef.current?.focus();
  } catch (error) {
    //console.error("Error fetching product:", error);
    setWarning({
      type: "warning",
      message:
        classifyApiError(error)?.message ?? "Unable to retrieve product.",
    });
  }
};

  // ====================================================
  // CUSTOMER INFO
  // ====================================================

  const handleOpenCustomerInfo = async () => {
    const phone = phoneNumber.trim();

    if (!phone) {
      setWarning({
        type: "warning",
        message: "Please enter a customer phone number.",
      });
      return;
    }

    if (phone.replace(/\D/g, "").length !== 11) {
      setWarning({
        type: "warning",
        message: "Customer phone number must be 11 digits.",
      });
      return;
    }

    setIsCustomerLoading(true);

    try {
      const customer = await getCustomerByPhone(phone);

      if (!customer) {
        setWarning({
          type: "warning",
          message: "Customer not found.",
        });
        return;
      }

      setCustomerInfo(customer);
      setIsCustomerInfoOpen(true);
    } catch (error) {
      console.error("Error fetching customer:", error);
      setWarning({
        type: "warning",
        message:
          classifyApiError(error)?.message ?? "Unable to retrieve customer.",
      });
    } finally {
      setIsCustomerLoading(false);
    }
  };


  const handleDeleteClick = (id: number) => {
    setDeleteProductId(id);
    setDeletePassword("");
    setDeleteError(false);
    setDeleteAuthOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deletePassword === DELETE_PASSWORD && deleteProductId !== null) {
      const deletedProduct = products.find(
        (product) => product.id === deleteProductId,
      );

      setProducts((previousProducts) =>
        previousProducts
          .map((product) =>
            product.id === deleteProductId
              ? { ...product, qty: product.qty - 1 }
              : product,
          )
          .filter((product) => product.qty > 0),
      );
      setDeleteAuthOpen(false);
      setDeleteProductId(null);
      setDeletePassword("");
      setDeleteError(false);

      /* The temp sale holds a server-side copy of this line, so a line that
         has left the till has to leave that copy too. A failure is reported
         but must not put the row back: the cashier already removed it. */
      if (deletedProduct && deletedProduct.qty <= 1) {
        try {
          const result = await deleteTempSalesInfo(
            user?.branchId ?? 0,
            user?.counterId ?? 0,
            deletedProduct.barcode,
          );

          if (result?.success === false) {
            setWarning({
              type: "warning",
              message:
                result.message ||
                "Unable to remove the product from the temp sale.",
            });
          }
        } catch (error) {
          setWarning({
            type: "warning",
            message:
              classifyApiError(error)?.message ??
              "Unable to remove the product from the temp sale.",
          });
        }
      }
    } else {
      setDeleteError(true);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteAuthOpen(false);
    setDeleteProductId(null);
    setDeletePassword("");
    setDeleteError(false);
  };

  // ====================================================
  // CALCULATIONS
  // ====================================================

  const hasProductDiscount = products.some((product) => product.disc > 0);

  /* A single line that does not allow an invoice discount blocks it for the
     whole bill. One Reward / WD voucher among the payment vouchers rules it
     out too; a normal voucher on its own leaves the discount available. */
  const hasInvoiceDiscountBlockedProduct = products.some(
    (product) => product.allowInvoiceDiscount === false,
  );

  const hasRewardOrWdVoucherPayment = voucherEntries.some((entry) =>
    isDiscountBlockedVoucherType(entry.redeemTypeName ?? ""),
  );

  const hasVoucherOrSlipPayment =
    hasRewardOrWdVoucherPayment || slipEntries.length > 0;

  const isInvoiceDiscountAllowed =
    !hasProductDiscount &&
    !hasInvoiceDiscountBlockedProduct &&
    !hasVoucherOrSlipPayment;

  const invoiceDiscountDisabledReason = hasProductDiscount
    ? "Invoice discount is unavailable when a product already carries a discount."
    : hasInvoiceDiscountBlockedProduct
      ? "Invoice discount is not allowed for a product in the cart."
      : slipEntries.length > 0
        ? "Invoice discount is unavailable when paying by slip."
        : hasRewardOrWdVoucherPayment
          ? "Invoice discount is unavailable when paying by a Reward / WD voucher."
          : null;

  const grossTotal = products.reduce(
    (total, product) => total + product.qty * product.unitPrice,
    0,
  );

  const productDiscount = products.reduce(
    (total, product) =>
      total + (product.qty * product.unitPrice * product.disc) / 100,
    0,
  );

  const productTotal = grossTotal - productDiscount;

  /* While the invoice discount is blocked the selection counts as none, so
     neither the field nor the payload keeps a discount picked earlier. */
  const effectiveDiscountId = isInvoiceDiscountAllowed
    ? selectedDiscountId
    : 0;

  /* Discount picked from GET /api/Discounts (null = none picked). */
  const selectedDiscount =
    discounts.find((record) => record.discountId === effectiveDiscountId) ??
    null;

  const invoiceDiscountAmount = isInvoiceDiscountAllowed
    ? computeDiscountAmount(productTotal, invoiceDiscount, selectedDiscount)
    : 0;

  /* The sale POST carries a percentage, so a fixed-amount discount is sent
     as the percentage it works out to on this basket. */
  const invoiceDiscountPercent = !isInvoiceDiscountAllowed
    ? 0
    : selectedDiscount && productTotal > 0
      ? round2((invoiceDiscountAmount / productTotal) * 100)
      : invoiceDiscount;

  /* VAT on the lines, after any line discount. */
  const lineVat = products.reduce((total, product) => {
    const discountedPrice =
      product.unitPrice - (product.unitPrice * product.disc) / 100;

    return total + (discountedPrice * product.qty * product.vat) / 100;
  }, 0);

  /* An invoice discount also cuts the VAT: the VAT of this invoice goes down
     by the same percentage as the invoice discount. */
  const totalVat = round2(lineVat * (1 - invoiceDiscountPercent / 100));

  /* The exchanged return's VAT comes off the sale's VAT. A return that
     carries more VAT than the sale charges floors the VAT at 0 — it is
     neither shown nor saved as a negative. */
  const netTotalVat = Math.max(0, round2(totalVat - excVatAmount));

  const netPayableBeforeVat = productTotal - invoiceDiscountAmount;

  /* Exchange returns are credited against this sale, so the return amount
     and its VAT come off the payable total, along with the Adj value the
     cashier typed. This is deliberately not clamped at zero: when the credit
     and adjustment outweigh the goods being taken, the payable goes negative
     and that excess surfaces as Change owed back to the customer. */
  const netPayable =
    netPayableBeforeVat + netTotalVat - Number(excAmount) - Number(adjustment);

  /* Refund Type only applies to an exchange: it is how the change owed for
     the credited return is paid back. No exchange, no refund type. */
  const hasExchangeReturn =
    Number(excAmount) > 0 || exchangeReturnRequestNo.trim() !== "";

  const totalQty = products.reduce((total, product) => total + product.qty, 0);

  const totalItems = products.length;

  const totalSP = products.reduce(
    (total, product) => total + (product.spCode ? 1 : 0),
    0,
  );

  // ====================================================
  // PAYMENTS
  // ====================================================

  /* Totals are derived from the per-entry summaries each modal reports. */
  const cardPaymentTotal = cardEntries.reduce((sum, e) => sum + e.amount, 0);
  const mfsTotal = mfsEntries.reduce((sum, e) => sum + e.amount, 0);
  const slipTotal = slipEntries.reduce((sum, e) => sum + e.amount, 0);
  const voucherTotal = voucherEntries.reduce((sum, e) => sum + e.amount, 0);

  const totalReceived =
    Number(cashReceived) +
    Number(cardPaymentTotal) +
    Number(mfsTotal) +
    Number(slipTotal) +
    Number(voucherTotal) +
    Number(walletAmount);

  /* Due is clamped at zero, but change is not: a negative payable (the
     exchange credit outweighs the sale) makes the whole excess fall out as
     change, on top of whatever the customer handed over. Adj is already
     inside netPayable, so it is not subtracted again here. */
  const change =
    totalReceived > netPayable
      ? Math.max(0, totalReceived - netPayable)
      : 0;

  const due =
    totalReceived < netPayable
      ? Math.max(0, netPayable - totalReceived)
      : 0;

  // ====================================================
  // EXCHANGE
  // ====================================================

  const r2Value = (value: number) => Math.round(value * 100) / 100;

  // ====================================================
  // CASH
  // ====================================================

  /* True while the typed cash has not been applied to the totals yet. */
  const isCashPending = (Number(cashInput) || 0) !== cashReceived;

  /* Enter / leaving the field applies the typed amount to Total Received,
     Due and Change. */
  const commitCash = () => {
    const value = r2Value(Number(cashInput) || 0);

    setCashReceived(value);
    setCashInput(value === 0 ? "" : String(value));
  };

  /* Exchange modal → the loaded return's amount (product price after
     discount) is credited into Exc. Amt, and its VAT is credited against the
     sale's VAT. Both replace any earlier exchange rather than stacking. */
  const handleExchange = (
    returnAmount: number,
    vatAmount: number,
    returnRequestNo: string,
    redeemReferenceNo: string,
  ) => {
    const credit = Math.max(0, Number(returnAmount) || 0);
    const vatCredit = Math.max(0, Number(vatAmount) || 0);

    setExcAmount(r2Value(credit));
    setExcVatAmount(r2Value(vatCredit));
    setExchangeReturnRequestNo(String(returnRequestNo ?? "").trim());
    setExchangeRedeemReferenceNo(String(redeemReferenceNo ?? "").trim());
    setIsExchangeOpen(false);
  };

  /* Cancelling the loaded return in the modal also drops its credit — the
     read-only Exc. Amt has no other way back to zero. */
  const handleCancelExchange = () => {
    setExcAmount(0);
    setExcVatAmount(0);
    setExchangeReturnRequestNo("");
    setExchangeRedeemReferenceNo("");
  };

  /* Customer Info modal → the customer's discount percentage, applied to the
     sale once the SMS verification code is accepted. */
  const handleCustomerDiscountApplied = (discountPercent: number) => {
    /* The customer's verified percentage replaces any picked discount. */
    setSelectedDiscountId(0);
    setInvoiceDiscount(Number(discountPercent) || 0);
  };

  // ====================================================
  // SAVE SALE (POST /api/RegularSales)
  // ====================================================

  /* Money values are rounded to 2 decimals before leaving the client. */
  const r2 = (value: number) => Math.round(value * 100) / 100;

  /* Cart line → RegularSales detail DTO. */
  const buildDetail = (product: CartProduct): RegularSaleDetailDto => {
    const lineTotal = product.qty * product.unitPrice;
    const unitDiscAmt = (product.unitPrice * product.disc) / 100;

    /* An invoice discount also cuts each line: the after-discount price and
       its VAT go down by the invoice discount percent. With no invoice
       discount the factor is 1, so nothing changes. */
    const invoiceFactor = 1 - invoiceDiscountPercent / 100;
    const unitPriceAftrDiscount =
      (product.unitPrice - unitDiscAmt) * invoiceFactor;
    const totalPriceAftrDiscount =
      (lineTotal - lineTotal * (product.disc / 100)) * invoiceFactor;

    return {
      productId: product.id,
      barcode: product.barcode,
      qty: product.qty,
      unitPrice: r2(product.unitPrice),
      totalPrice: r2(lineTotal),
      discountPercent: product.disc,
      discountAmt: r2(lineTotal - totalPriceAftrDiscount),
      unitPriceAftrDiscount: r2(unitPriceAftrDiscount),
      totalPriceAftrDiscount: r2(totalPriceAftrDiscount),
      unitVAT: r2((product.unitPrice * product.vat) / 100),
      unitVATAftrDiscount: r2((unitPriceAftrDiscount * product.vat) / 100),
      vatPercent: product.vat,
      /* VAT category comes from the barcode lookup — carried through to the
         sale detail, but never shown in the cart table. */
      vatCategoryId: product.vatCategoryId ?? 0,
      /* This screen prices products VAT-exclusive — VAT is added on
         top of the discounted price, so these amounts are not
         VAT-inclusive. */
      isIncludingVAT: false,
    };
  };

  const buildSalePayload = (): RegularSalePayload => {
    /* VAT on the undiscounted line totals (VAT before discount). */
    const vatBfrDiscount = products.reduce(
      (total, product) =>
        total + (product.qty * product.unitPrice * product.vat) / 100,
      0,
    );

    /* One payment row per entry that was actually used; each row carries
       the channelId, the channel option chosen in its modal, and the
       reference fields. */
    const paymentRows: RegularSalePaymentDto[] = [];

    /* Rows that must be sent even with a 0 amount (the card-type row) are
       pushed directly instead of via addPayment. */
    const addPaymentRow = (
      channelId: number,
      channelOptionId: number,
      paidAmt = 0,
      referenceNo = "",
      referenceId = 0,
    ) => {
      paymentRows.push({
        channelId,
        channelOptionId,
        paidAmt: r2(paidAmt),
        referenceNo,
        referenceId,
      });
    };

    /* Channel ids: Cash 1, MFS 2, Card 3, POS Machine 4, Voucher 5,
       Slip 6. Wallet has no configured channel yet, so it is sent as 0.
       referenceId is only filled for voucher and slip payments. */
    const addPayment = (
      channelId: number,
      paidAmt: number,
      channelOptionId = 1,
      referenceNo = "",
      referenceId = 0,
    ) => {
      if (paidAmt > 0) {
        addPaymentRow(
          channelId,
          channelOptionId,
          paidAmt,
          referenceNo,
          referenceId,
        );
      }
    };

    /* Cash posts with channel option 1. */
    addPayment(PAYMENT_CHANNEL_IDS.cash, Number(cashReceived), 1);

    /* A card payment is posted as one channel-4 row: the POS machine option
       plus the amount. The card type is no longer captured in the modal. */
    cardEntries.forEach((entry) => {
      const posMachineId = entry.posMachineId ?? 0;

      if (posMachineId > 0) {
        addPaymentRow(
          PAYMENT_CHANNEL_IDS.posMachine,
          posMachineId,
          entry.amount,
        );
        return;
      }

      /* No POS machine recorded on the entry — keep the amount on the card
         row so the payment is not lost. */
      addPayment(PAYMENT_CHANNEL_IDS.card, entry.amount);
    });

    mfsEntries.forEach((entry) =>
      addPayment(PAYMENT_CHANNEL_IDS.mfs, entry.amount, entry.channelOptionId),
    );

    slipEntries.forEach((entry) =>
      addPayment(
        PAYMENT_CHANNEL_IDS.slip,
        entry.amount,
        entry.channelOptionId,
        entry.refNo ?? "",
        entry.requestId ?? 0,
      ),
    );

    voucherEntries.forEach((entry) =>
      addPayment(
        PAYMENT_CHANNEL_IDS.voucher,
        entry.amount,
        entry.channelOptionId,
        entry.refNo ?? "",
        entry.requestId ?? 0,
      ),
    );

    addPayment(0, Number(walletAmount));

    return {
      master: {
        branchId: user?.branchId ?? 0,
        counterId: user?.counterId ?? 0,
        userName: user?.username ?? "",
        customerContact: phoneNumber.trim(),
        totalQty,
        totalProdPrice: r2(grossTotal),
        discountId: effectiveDiscountId,
        discountPercent: r2(invoiceDiscountPercent),
        discountAmt: r2(productDiscount + invoiceDiscountAmount),
        adjustmentAmt: r2(Number(adjustment)),
        priceAftrDiscount: r2(netPayableBeforeVat),
        vatBfrDiscount: r2(vatBfrDiscount),
        vatAftrDiscount: r2(netTotalVat),
        returnAmt: r2(Number(excAmount)),
        totalPayableAmt: r2(netPayable),
        totalPaid: r2(totalReceived),
        changeAmt: r2(change),
        changeType: hasExchangeReturn ? refundType : "",
        changeRefNo:
          hasExchangeReturn && refundType === "Slip"
            ? changeRefNo.trim()
            : "",
        /* Both are always sent — the API rejects the POST when either is
           missing, so a plain sale sends them as empty strings. */
        returnRequestNo: hasExchangeReturn ? exchangeReturnRequestNo : "",
        redeemReferenceNo: hasExchangeReturn ? exchangeRedeemReferenceNo : "",
      },
      details: products.map(buildDetail),
      payments: paymentRows,
    };
  };

  /* Clear the till for the next customer. */
  const resetSale = () => {
    setProducts([]);
    setBarcodeInput("");
    setSpCodeInput("");
    setQtyInput(1);
    setPhoneNumber("");
    setCustomerInfo(null);
    setInvoiceDiscount(0);
    setSelectedDiscountId(0);
    setTempLoadError(null);
    setTempLoadLabel(null);
    cartTouchedRef.current = false;
    setAdjustment("");
    setExcAmount(0);
    setExcVatAmount(0);
    setExchangeReturnRequestNo("");
    setExchangeRedeemReferenceNo("");
    setExchangeResetKey((key) => key + 1);
    setCashInput("");
    setCashReceived(0);
    setIsGiftBill(false);
    setRefundType("Cash");
    setChangeRefNo("");
    setCardEntries([]);
    setMfsEntries([]);
    setSlipEntries([]);
    setVoucherEntries([]);
    setWalletAmount(0);
    setSyncWarning(null);
  };

  const handleSaveSale = async () => {
    if (products.length === 0) {
      setSaveNotice({
        type: "error",
        message: "Add at least one product before saving the sale.",
      });
      return;
    }

    if (!phoneNumber.trim()) {
      setSaveNotice({
        type: "error",
        message: "Customer phone number is required.",
      });
      return;
    }

    if (phoneNumber.trim().replace(/\D/g, "").length !== 11) {
      setSaveNotice({
        type: "error",
        message: "Customer phone number must be 11 digits.",
      });
      return;
    }

    /* A refund paid by slip is only traceable with its slip number. There is
       no refund without an exchange, so the check only applies with one. */
    if (hasExchangeReturn && refundType === "Slip" && !changeRefNo.trim()) {
      setSaveNotice({
        type: "error",
        message: "CS No is required when the refund type is Slip.",
      });
      return;
    }

    /* The cash field is confirmed with Enter — a save attempted while an
       amount is still unapplied applies it first and stops there, so the
       sale can never be saved against a stale cash amount. */
    if (isCashPending) {
      commitCash();
      setSaveNotice({
        type: "success",
        message: "Cash amount applied. Press Save again to complete the sale.",
      });
      return;
    }

    if (due > 0) {
      setSaveNotice({
        type: "error",
        message: `Cannot save \u2014 the sale still has a due of ${due.toFixed(2)}.`,
      });
      return;
    }

    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setSaveNotice(null);

    /* Captured before resetSale() clears the till. */
    const changeAmount = change;
    const changeType = hasExchangeReturn ? refundType : "Cash";
    const changeRef = hasExchangeReturn ? changeRefNo : "";
    const printGiftCopy = isGiftBill;
    const customerName = customerInfo?.customerName ?? "";
    const customerPhone = phoneNumber.trim();

    try {
      const result = await createRegularSale(buildSalePayload());

      if (result?.success === false) {
        setSaveNotice({
          type: "error",
          message: result.message || "The sale could not be saved.",
        });
        return;
      }

      /* Snapshot everything the receipt needs before the till is cleared. */
      const billItems: BillItem[] = products.map((product) => ({
        name: product.prodName,
        barcode: product.barcode,
        vatPercent: product.vat,
        qty: product.qty,
        unitPrice: product.unitPrice,
        total: r2(product.qty * product.unitPrice),
      }));

      const paymentParts = [
        Number(cashReceived) > 0 ? "Cash" : null,
        Number(cardPaymentTotal) > 0 ? "Card" : null,
        Number(mfsTotal) > 0 ? "MFS" : null,
        Number(slipTotal) > 0 ? "Slip" : null,
        Number(voucherTotal) > 0 ? "Voucher" : null,
        Number(walletAmount) > 0 ? "Wallet" : null,
      ].filter((part): part is string => part !== null);

      const billSnapshot: BillSaleData = {
        invoiceNo:
          readInvoiceNo(result?.data) ??
          buildFallbackInvoiceNo(myBranchId, counterId, new Date()),
        date: formatReceiptDate(new Date()),
        invoiceBy: user?.displayName || user?.username || "Cashier",
        totalQty,
        totalProductPrice: r2(grossTotal),
        discountPercent: r2(invoiceDiscountPercent),
        discountAmount: r2(productDiscount + invoiceDiscountAmount),
        adjustmentAmount: r2(Number(adjustment)),
        subTotal: r2(netPayableBeforeVat),
        exchangedProductAmount: r2(Number(excAmount)),
        vatAmount: r2(netTotalVat),
        totalPayable: r2(netPayable),
        cashAmount: r2(Number(cashReceived)),
        cardAmount: r2(Number(cardPaymentTotal)),
        mfsAmount: r2(Number(mfsTotal)),
        slipAmount: r2(Number(slipTotal)),
        voucherAmount: r2(Number(voucherTotal)),
        totalReceived: r2(totalReceived),
        changeAmount: r2(changeAmount),
        paymentMode: paymentParts.length ? paymentParts.join(" + ") : "Cash",
      };

      resetSale();
      setMfsModalResetKey((prev) => prev + 1); // Reset MFS modal state
      setSaveNotice({ type: "success", message: "Sale saved successfully." });
     

      /* A slip refund with its CS No also prints a refund-only receipt, as a
         second page of the same print job as the bill. Always written, so a
         slip from an earlier sale can never ride along with this one. */
      setSlipData(
        changeType === "Slip" && changeRef.trim()
          ? {
              creditSlipNo: changeRef.trim(),
              name: customerName,
              phone: customerPhone,
              amount: r2(changeAmount),
              createdTime: billSnapshot.date,
            }
          : null,
      );

      /* Show the bill and auto-trigger the print dialog. */
      setBillData({
        sale: billSnapshot,
        items: billItems,
        giftCopy: printGiftCopy,
      });

      /* Surface the change due to the customer. */
      if (changeAmount > 0) {
        setChangeModal({
          amount: changeAmount,
          type: changeType,
          refNo: changeRef,
        });
      }
    } catch (error) {
      console.error("Save sale error:", error);
      setSaveNotice({
        type: "error",
        message: classifyApiError(error)?.message ?? "Unable to save the sale.",
      });
    } finally {
      setIsSaving(false);
    }
  };
  // ====================================================
  // REPRINT INVOICE (GET /api/RegularSales/reprint-invoice/{counterNo})
  // ====================================================

  /* Pulls the invoice saved for this counter and prints it through the same
     sheet a fresh sale uses. The Gift Bill button asks for the gift format. */
  const handleReprint = async (gift: boolean) => {
    if (isReprinting) {
      return;
    }

    if (!counterId) {
      setSaveNotice({
        type: "error",
        message: "This session has no POS counter, so no invoice can be reprinted.",
      });
      return;
    }

    setIsReprinting(true);
    setSaveNotice(null);

    try {
      const result = await getReprintInvoice(counterId);

      if (!result.success || !result.data) {
        setSaveNotice({
          type: "error",
          message:
            result.message ||
            "No invoice found on this counter to reprint.",
        });
        return;
      }

      const { master, details, payments } = result.data;

      /* Money split per channel, so the summary matches the original bill. */
      const sumByChannel = (channelId: number) =>
        r2(
          payments
            .filter((payment) => payment.channelId === channelId)
            .reduce((total, payment) => total + payment.paidAmt, 0),
        );

      const paymentNames = Array.from(
        new Set(
          payments
            .filter((payment) => payment.paidAmt > 0)
            .map(
              (payment) =>
                payment.channelName.trim() ||
                REPRINT_CHANNEL_NAMES[payment.channelId] ||
                "",
            )
            .filter((name) => name !== ""),
        ),
      );

      const invoiceDate = master.invoiceDate
        ? new Date(master.invoiceDate)
        : null;

      const sale: BillSaleData = {
        invoiceNo: master.invoiceNo || "\u2014",
        date:
          invoiceDate && !Number.isNaN(invoiceDate.getTime())
            ? formatReceiptDate(invoiceDate)
            : "",
        invoiceBy:
          master.createdBy > 0
            ? String(master.createdBy)
            : user?.displayName || user?.username || "Cashier",
        totalQty: master.totalQty,
        totalProductPrice: r2(master.totalProdPrice),
        discountPercent: r2(master.discountPercent),
        discountAmount: r2(master.discountAmt),
        adjustmentAmount: r2(master.adjustmentAmt),
        subTotal: r2(master.priceAftrDiscount),
        exchangedProductAmount: r2(master.returnAmt),
        vatAmount: r2(master.vatAftrDiscount),
        totalPayable: r2(master.totalPayableAmt),
        cashAmount: sumByChannel(PAYMENT_CHANNEL_IDS.cash),
        cardAmount: r2(
          sumByChannel(PAYMENT_CHANNEL_IDS.card) +
            sumByChannel(PAYMENT_CHANNEL_IDS.posMachine),
        ),
        mfsAmount: sumByChannel(PAYMENT_CHANNEL_IDS.mfs),
        slipAmount: sumByChannel(PAYMENT_CHANNEL_IDS.slip),
        voucherAmount: sumByChannel(PAYMENT_CHANNEL_IDS.voucher),
        totalReceived: r2(master.totalPaid),
        changeAmount: r2(master.changeAmt),
        paymentMode: paymentNames.length ? paymentNames.join(" + ") : "\u2014",
      };

      const billItems: BillItem[] = details.map((detail) => ({
        name: detail.shortName || detail.fullName,
        barcode: detail.barcode,
        vatPercent: detail.vatPercent,
        qty: detail.qty,
        unitPrice: detail.unitPrice,
        total: detail.totalPrice,
      }));

      /* A reprint never carries the refund slip of an earlier sale. */
      setSlipData(null);

      setBillData({
        sale,
        items: billItems,
        giftCopy: false,
        giftOnly: gift,
        cashierName: sale.invoiceBy,
      });

      setSaveNotice({
        type: "success",
        message: gift
          ? "Gift bill sent to the printer."
          : "Bill sent to the printer.",
      });
    } catch (error) {
      console.error("Reprint invoice error:", error);
      setSaveNotice({
        type: "error",
        message:
          classifyApiError(error)?.message ??
          "Unable to reprint the invoice.",
      });
    } finally {
      setIsReprinting(false);
    }
  };

  // ====================================================
  // REF SLIP REPRINT (GET /api/RegularSales/reprint-slip/{counterNo})
  // ====================================================

  /* Pulls the refund credit slip of this counter's last sale and prints it
     on its own — no bill page goes with it. */
  const handleRefSlip = async () => {
    if (isPrintingSlip) {
      return;
    }

    if (!counterId) {
      setSaveNotice({
        type: "error",
        message: "This session has no POS counter, so no slip can be reprinted.",
      });
      return;
    }

    setIsPrintingSlip(true);
    setSaveNotice(null);

    try {
      const result = await getReprintSlip(counterId);

      if (!result.success || !result.data) {
        setSaveNotice({
          type: "error",
          message:
            result.message ||
            "No credit slip found on this counter to reprint.",
        });
        return;
      }

      const slip = result.data;
      const slipDate = slip.createdAt ? new Date(slip.createdAt) : null;

      /* Clear any pending bill so this print job carries the slip only. */
      setBillData(null);

      setSlipPrint({
        creditSlipNo: slip.changeRefNo || "\u2014",
        name: slip.customerName,
        phone: slip.customerContact,
        amount: r2(slip.changeAmt),
        createdTime:
          slipDate && !Number.isNaN(slipDate.getTime())
            ? formatCreditSlipDate(slipDate)
            : "",
      });

      setSaveNotice({
        type: "success",
        message: "Ref slip sent to the printer.",
      });
    } catch (error) {
      console.error("Reprint slip error:", error);
      setSaveNotice({
        type: "error",
        message:
          classifyApiError(error)?.message ??
          "Unable to reprint the credit slip.",
      });
    } finally {
      setIsPrintingSlip(false);
    }
  };

  const handlePauseSale = async () => {

    if (products.length === 0) {
      setSaveNotice({
        type: "error",
        message: "Add at least one product before pausing the sale.",
      });
      return;
    }
    if (!phoneNumber.trim()) {
      setSaveNotice({
        type: "error",
        message: "Customer phone number is required.",
      });
      return;
    }

    if (phoneNumber.trim().replace(/\D/g, "").length !== 11) {
      setSaveNotice({
        type: "error",
        message: "Customer phone number must be 11 digits.",
      });
      return;
    }
    if (isPausing) {
      return;
    }
    setIsPausing(true);
    setSaveNotice(null);
    try{
      const payload: PausedSalePayload = {
        master: {
          invoiceType: "REGULAR",
          branchId: user?.branchId ?? 0,
          counterId: user?.counterId ?? 0,
          CustomerContact: phoneNumber.trim(),
      },
      details: products.map((product) => ({
        productId: product.id,
        barcode: product.barcode, 
        qty: product.qty, 

    })),
    };
    const result = await createPausedSale(payload);
    if (result&&(result as any)?.success===false) {
      setSaveNotice({
        type: "error",
        message: (result as any)?.message ?? "Unable to pause the sale.",
      });
    }
    resetSale();
   setMfsModalResetKey((prev) => prev + 1); // Reset MFS modal state
   setSaveNotice({ type: "success", message: "Sale paused successfully." });
    }
    catch (error) {
      console.error("Pause sale error:", error);
      setSaveNotice({
        type: "error",
        message: classifyApiError(error)?.message ?? "Unable to pause the sale.",
      });
    }
    finally {
      setIsPausing(false);
    }
  }
  

  // ====================================================
  // RESUME PAUSED INVOICE
  // ====================================================

  /* Resuming a paused invoice travels through the temp table: every paused
     line is POSTed there first, then the cart is rebuilt from the temp table
     itself — which also brings back whatever was already scanned on this till.
     The paused lines are mapped locally as a fallback, so a backend that has
     not caught up never leaves the cashier with an empty cart. */
  const handleResumeLoad = async (
    items: PausedInvoiceDetailDto[],
    invoice: PausedInvoiceListItemDto,
  ) => {
    const contact = invoice.customerContact?.trim() ?? "";

    if (items.length === 0) {
      setSaveNotice({
        type: "error",
        message: `Paused invoice ${invoice.invoiceNo} has no products.`,
      });
      return;
    }

    const mappedProducts: CartProduct[] = items.map((item) => ({
      id: item.productId,
      barcode: item.barcode,
      prodName: item.fullName || item.shortName,
      group: "",
      type: "",
      category: null,
      style: null,
      brandName: "",
      size: "",
      color: null,
      unitPrice: item.salesPrice,
      disc: Number(item.discountPercent) || 0,
      vat: item.vatPercent,
      vatCategoryId: item.vatCategoryId ?? 0,
      productDescription: "",
      qty: item.qty,
      spCode: "",
      allowInvoiceDiscount: item.allowInvoiceDiscount,
    }));

    setIsResumeModalOpen(false);

    /* No till identity → nothing can be synced, so the lines go straight in. */
    if (!myBranchId) {
      cartTouchedRef.current = true;
      setProducts(mappedProducts);

      if (contact) {
        setPhoneNumber(contact);
      }

      setSaveNotice({
        type: "success",
        message: `Paused invoice ${invoice.invoiceNo} loaded.`,
      });
      return;
    }

    setIsTempLoading(true);
    setTempLoadError(null);
    setTempLoadLabel("Moving the paused invoice through the temp table...");

    try {
      for (const item of items) {
        const result = await postTempSalesInfo({
          branchId: myBranchId,
          counterId,
          userName: user?.username ?? "",
          productId: item.productId,
          barcode: item.barcode,
          qty: item.qty,
          customerContact: contact,
        });

        if (result?.success === false) {
          throw new Error(
            result.message || "Temp sale sync failed for this product.",
          );
        }
      }

      const res = await getTempSalesInfo(myBranchId, counterId);

      if (res.success === false) {
        throw new Error(res.message || "Unable to load the saved temp sale.");
      }

      const rows = Array.isArray(res.data) ? res.data : [];

      cartTouchedRef.current = true;
      setProducts(rows.length > 0 ? mergeTempSaleRows(rows) : mappedProducts);

      if (contact) {
        setPhoneNumber(contact);
      }

      setSaveNotice({
        type: "success",
        message: `Paused invoice ${invoice.invoiceNo} loaded.`,
      });
    } catch (error) {
      console.error("Resume paused invoice error:", error);
      setTempLoadError(
        classifyApiError(error)?.message ??
          "Unable to load the paused invoice.",
      );
    } finally {
      setIsTempLoading(false);
      setTempLoadLabel(null);
    }
  };

  /* Notices fade away on their own after 3 seconds. */
  useEffect(() => {
    if (!saveNotice) return;

    const timeoutId = setTimeout(() => setSaveNotice(null), 3000);
    return () => clearTimeout(timeoutId);
  }, [saveNotice]);
  useEffect(() => {
    if(!warning) return;

    const timeoutId = setTimeout(
      () => setWarning(null),
      WARNING_AUTO_DISMISS_MS,
    );
    return () => clearTimeout(timeoutId);
  },[warning]);
  useEffect(() => {
    if (!syncWarning) return;

    const timeoutId = setTimeout(
      () => setSyncWarning(null),
      WARNING_AUTO_DISMISS_MS,
    );
    return () => clearTimeout(timeoutId);
  }, [syncWarning]);

  /* The action bar labels the button "Save [Alt+S]" — keep Alt+S and
     Ctrl+Enter working, alongside the cashier's other shortcuts. */
  const saveSaleRef = useRef<() => void>(() => {});

  useEffect(() => {
    saveSaleRef.current = handleSaveSale;
  });

  /* A shortcut must never fire while one of the modals is in front of the
     till — saving mid-payment-entry would post a half-paid sale. */
  const isAnyModalOpen =
    isCardPaymentModalOpen ||
    isMfsPaymentModalOpen ||
    isSlipPaymentModalOpen ||
    isVoucherPaymentModalOpen ||
    isWalletOpen ||
    isCustomerInfoOpen ||
    isExchangeOpen ||
    isResumeModalOpen ||
    deleteAuthOpen ||
    billData !== null ||
    changeModal !== null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isAnyModalOpen) return;

      const key = event.key;
      const lowerKey = key.toLowerCase();

      /* Save — Alt+S (or Ctrl+Enter): same handler as the Save button. */
      if (
        (event.altKey && lowerKey === "s") ||
        (event.ctrlKey && key === "Enter")
      ) {
        event.preventDefault();
        saveSaleRef.current();
        return;
      }

      /* Barcode — F8 or Alt+B. */
      if (key === "F8" || (event.altKey && lowerKey === "b")) {
        event.preventDefault();
        barcodeInputRef.current?.focus();
        return;
      }

      /* Customer phone — F9 or Alt+C. */
      if (key === "F9" || (event.altKey && lowerKey === "c")) {
        event.preventDefault();
        phoneInputRef.current?.focus();
        return;
      }

      /* Cash — F2 puts the cashier in the cash amount field. */
      if (key === "F2") {
        event.preventDefault();
        cashInputRef.current?.focus();
        return;
      }

      /* Card — F4. */
      if (key === "F4") {
        event.preventDefault();
        setIsCardPaymentModalOpen(true);
        return;
      }

      /* MFS — F7. */
      if (key === "F7") {
        event.preventDefault();
        setIsMfsPaymentModalOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAnyModalOpen]);

  /* The till opens ready to scan. */
  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, []);

  /* Temp table restore: pulls whatever the backend stored for this till into
     the sale table. Runs when the till opens and again whenever the branch or
     counter changes; the Retry button reuses the same callback. */
  const loadTempSales = useCallback(async () => {
    if (!myBranchId) {
      return;
    }

    /* Only the newest load may apply its result. */
    const attempt = tempLoadAttemptRef.current + 1;
    tempLoadAttemptRef.current = attempt;

    setIsTempLoading(true);
    setTempLoadError(null);
    setTempLoadLabel(null);

    try {
      for (let tryNo = 1; tryNo <= 2; tryNo += 1) {
        try {
          const res = await getTempSalesInfo(myBranchId, counterId);

          if (tempLoadAttemptRef.current !== attempt) {
            return;
          }

          if (res.success === false) {
            setTempLoadError(
              res.message || "Unable to load the saved temp sale.",
            );
            return;
          }

          const rows = Array.isArray(res.data) ? res.data : [];

          if (rows.length === 0) {
            return;
          }

          /* A slow response must not wipe what the cashier already scanned. */
          if (cartTouchedRef.current) {
            return;
          }

          setProducts(mergeTempSaleRows(rows));

          /* Restore the customer phone that was saved with the temp sale. */
          const tempContact = rows.find((row) => row.customerContact)
            ?.customerContact;

          if (tempContact) {
            setPhoneNumber((current) => current.trim() || tempContact);
          }

          return;
        } catch (err) {
          if (tempLoadAttemptRef.current !== attempt) {
            return;
          }

          if (tryNo === 2) {
            console.error("Failed to load temporary sales:", err);
            setTempLoadError(
              classifyApiError(err)?.message ??
                "Unable to load the saved temp sale.",
            );
            return;
          }

          /* One quick retry rides out a dropped connection before the
             cashier is shown an error. */
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }
    } finally {
      if (tempLoadAttemptRef.current === attempt) {
        setIsTempLoading(false);
      }
    }
  }, [myBranchId, counterId]);

  const retryLoadTempSales = () => {
    void loadTempSales();
  };

  useEffect(() => {
    /* Deferred a tick so the first render commits before the request starts. */
    const timerId = window.setTimeout(() => {
      void loadTempSales();
    }, 0);

    return () => window.clearTimeout(timerId);
  }, [loadTempSales]);

  /* Leaving the till mid-request must not update state afterwards. */
  useEffect(() => {
    return () => {
      tempLoadAttemptRef.current += 1;
    };
  }, []);

  /* Invoice discount dropdown: GET /api/Discounts once per screen, keeping
     only the discounts that are usable right now. */
  useEffect(() => {
    let cancelled = false;

    getDiscounts()
      .then((res) => {
        if (cancelled) return;

        if (res?.success === false) {
          setDiscountsError(res.message || "Unable to load discounts.");
          setDiscounts([]);
          return;
        }

        setDiscounts(extractDiscountList(res?.data).filter(isDiscountUsableNow));
        setDiscountsError(null);
      })
      .catch((error) => {
        if (cancelled) return;

        console.error("Discount list error:", error);
        setDiscountsError(
          classifyApiError(error)?.message ?? "Unable to load discounts.",
        );
        setDiscounts([]);
      })
      .finally(() => {
        if (cancelled) return;
        setIsDiscountsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* Payment-type dropdown values for every modal: GET /api/TransactionChannelOptions
     once on page load. Every option's value IS the channelOptionId that the
     sale POST sends back with the payment row. */
  useEffect(() => {
    let cancelled = false;

    getTransactionChannelOptions()
      .then((res) => {
        if (cancelled) return;
        setTransactionChannelOptions(Array.isArray(res.data) ? res.data : []);
      })
      .catch((error) => {
        console.error("Transaction channel options error:", error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* Card modal: POS machines are channel 4. */
  const posMachineOptions = toChannelDropdownOptions(
    transactionChannelOptions,
    PAYMENT_CHANNEL_IDS.posMachine,
  );

  /* MFS modal: provider = channel 2. */
  const mfsChannelOptions = toChannelDropdownOptions(
    transactionChannelOptions,
    PAYMENT_CHANNEL_IDS.mfs,
  );

  /* Slip modal: slip type = channel 6. */
  const slipChannelOptions = toChannelDropdownOptions(
    transactionChannelOptions,
    PAYMENT_CHANNEL_IDS.slip,
  );

  /* Voucher modal: voucher type = channel 5. */
  const voucherChannelOptions = toChannelDropdownOptions(
    transactionChannelOptions,
    PAYMENT_CHANNEL_IDS.voucher,
  );

  // ====================================================
  // FULLSCREEN
  // ====================================================

  const toggleFullScreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();

        setIsFullScreen(true);
      } else {
        await document.exitFullscreen();

        setIsFullScreen(false);
      }
    } catch (error) {
      console.error(error);
    }
  };

  // ====================================================
  // UI
  // ====================================================

  return (
    <div
      className="
      flex
      h-full
      w-full
      overflow-hidden
      bg-[#F5F7F3]
      p-2
      text-[#17231D]
    "
    >
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">

      {/* ================================================= */}
      {/* POS HEADER */}
      {/* ================================================= */}

      <header
        className="
        flex
        h-11
        shrink-0
        items-center
        justify-between
        border-b
        border-[#DDE5DF]
        bg-[#10673E]
        px-3
        text-white
      "
      >
        <div
          className="
          flex
          items-center
          gap-2
        "
        >
          <div>
          <Link to="/dashboard"><img
          src={logo}
          alt="Company Logo"
          className="h-8 w-auto object-contain"
        /></Link>
        </div>
          <div
            className="
            flex
            h-7
            w-7
            items-center
            justify-center
            rounded-md
            bg-white/10
          "
          >
            
              <ShoppingCart size={16} />
            
          </div>

          <div>
            <p
              className="
              text-sm
              font-semibold
              leading-none
            "
            >
              Sales Entry
            </p>

            <p
              className="
              mt-0.5
              text-sm
              text-white/60
            "
            >
              Point of Sale
            </p>
          </div>
          
        </div>
        

        <div
          className="
          flex
          items-center
          gap-5
          text-sm
          text-white/70
        "
        >
          <span>
            Branch: <b className="text-white">{myBranchId || "--"}</b>
          </span>

          <span>
            Counter: <b className="text-white">{counterId || "--"}</b>
          </span>

          <span>
            User:{" "}
            <b className="text-white">
              {user?.displayName || user?.username || "Cashier"}
            </b>
          </span>

          <button
            type="button"
            onClick={toggleFullScreen}
            className="
              rounded-md
              p-1.5
              text-white/70
              hover:bg-white/10
              hover:text-white
            "
          >
            {isFullScreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>

        </header>

      {/* ================================================= */}
      {/* MAIN AREA — INPUT + TABLE (left) | PAYMENT (right) */}
      {/* ================================================= */}

      <div
        className="
        mt-2
        flex
        min-h-0
        flex-1
        flex-col
        overflow-hidden
      "
      >
        {/* LEFT COLUMN: TOP INPUT + PRODUCT TABLE */}
          {/* TOP INPUT AREA */}

          <section
            className="
            shrink-0
            border
            border-[#DDE5DF]
            bg-white
            p-2.5
          "
          >
          <div className="flex flex-col gap-3 xl:flex-row">
  {/* PRODUCT INPUT */}
  <div className="flex flex-1 gap-2">
    {/* Barcode - slightly decreased from 1.6 to 1.3 */}
    <div className="flex-[1.3]">
      <Field label="Barcode" icon={<Scan size={13} />}>
        <div className="flex gap-1.5">
          <input
            ref={barcodeInputRef}
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleAddProduct();
              }
            }}
            className={smallInputClass}
            placeholder="Scan barcode"
          />

          <label
            className="
              flex h-8 w-8 shrink-0 cursor-pointer
              items-center justify-center rounded-md
              border border-[#DDE5DF]
              bg-[#F1F8F3]
            "
          >
            <input
              type="checkbox"
              checked={isSpEnabled}
              onChange={(e) => setIsSpEnabled(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#0E9351]"
            />
          </label>
        </div>
      </Field>
    </div>

    {/* SP Code */}
    <div className="shrink-0">
      <Field label="SP Code" icon={<Package size={13} />}>
        <input
          value={spCodeInput}
          disabled={!isSpEnabled}
          onChange={(e) => setSpCodeInput(e.target.value)}
          onBlur={() => {
            if (isSpEnabled && spCodeInput.trim()) {
              void handleCheckEmployee();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleCheckEmployee();
              barcodeInputRef.current?.focus();
            }
          }}
          className="
            h-8 w-20 rounded-md
            border border-[#DDE5DF]
            bg-white px-2.5 text-sm
            outline-none
            focus:border-[#0E9351]
            disabled:cursor-not-allowed
            disabled:bg-[#F3F4F2]
            disabled:text-gray-400
          "
          placeholder="SP code"
        />
      </Field>
    </div>

    {/* Quantity */}
    <div className="w-28 shrink-0">
      <Field label="Quantity" icon={<Hash size={13} />}>
        <div className="flex gap-1.5">
          <input
            type="number"
            min={1}
            value={qtyInput}
            onChange={(e) => setQtyInput(Number(e.target.value))}
            className="
              h-8 min-w-0 flex-1
              rounded-md border border-[#DDE5DF]
              px-2 text-center text-sm
              outline-none
              focus:border-[#0E9351]
            "
          />

          <button
            type="button"
            onClick={handleAddProduct}
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-md bg-[#0E9351]
              text-white transition
              hover:bg-[#10673E]
            "
          >
            <Plus size={16} />
          </button>
        </div>
      </Field>
    </div>
  </div>

  {/* CUSTOMER / ADJUSTMENT / EXC. AMT / DISCOUNT */}
  <div className="flex flex-1 gap-2">
    {/* Customer Phone - slightly decreased from 1.3 to 1.0 */}
    <div className="flex-1">
      <Field label="Customer Phone *" icon={<Phone size={13} />}>
        <div className="flex gap-1.5">
          <input
            ref={phoneInputRef}
            value={phoneNumber}
            onChange={(e) =>
              setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 11))
            }
            inputMode="numeric"
            maxLength={11}
            className="h-8 min-w-0 flex-1 rounded-md border border-[#DDE5DF] bg-white px-2.5 text-sm text-[#17231D] outline-none placeholder:text-[#9AA29C] focus:border-[#0E9351] focus:ring-2 focus:ring-[#0E9351]/15"
            placeholder="11 digit phone number"
          />
          <button
            type="button"
            onClick={handleOpenCustomerInfo}
            disabled={isCustomerLoading}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#DDE5DF] bg-[#F1F8F3] text-[#10673E] transition-all hover:border-[#0E9351] hover:bg-[#E8F5ED] disabled:cursor-not-allowed disabled:opacity-50"
            title="Customer Info"
          >
            <UserRound size={14} />
          </button>
        </div>
      </Field>
    </div>

    {/* Adjustment */}
    <div className="flex-1">
      <Field label="Adj" icon={<Settings size={13} />}>
        <input
          type="text"
          inputMode="decimal"
          value={adjustment}
         onChange={(e) => {
    const raw = e.target.value;

    // Allow clearing the input completely
    if (raw === "") {
      setAdjustment("");
      return;
    }

    // Strip any leading dots so we only work with digits/decimals, then prefix with "."
    const cleaned = raw.replace(/^\.+/, "");

    // Allow digits with at most one decimal point (e.g. "5", "25", "1.5")
    if (/^\d*\.?\d*$/.test(cleaned)) {
      setAdjustment(`.${cleaned}`);
    }
  }}
          className=" h-8
  w-17
  rounded-md
  border
  border-[#DDE5DF]
  bg-white
  px-2.5
  text-sm
  text-[#17231D]
  outline-none
  transition
  focus:border-[#0E9351]
  focus:ring-2
  focus:ring-[#0E9351]/15"
        />
      </Field>
    </div>

    {/* Invoice Discount — options come from GET /api/Discounts */}
    <div className="flex-1">
      <Field label="Discount" icon={<Percent size={13} />}>
        <select
          value={effectiveDiscountId}
          onChange={(e) => setSelectedDiscountId(Number(e.target.value))}
          disabled={!isInvoiceDiscountAllowed || isDiscountsLoading}
          title={invoiceDiscountDisabledReason ?? discountsError ?? undefined}
          className="
            h-8 w-full rounded-md
            border border-[#DDE5DF]
            bg-white px-2 text-sm
            outline-none
            focus:border-[#0E9351]
            disabled:bg-[#F3F4F2]
          "
        >
          <option value={0}>
            {!isInvoiceDiscountAllowed
              ? "Discount unavailable"
              : isDiscountsLoading
                ? "Loading discounts..."
                : invoiceDiscount > 0 && !selectedDiscount
                  ? String(invoiceDiscount) + "% (customer)"
                  : "No discount"}
          </option>

          {discounts.map((record) => (
            <option key={record.discountId} value={record.discountId}>
              {formatDiscountOption(record)}
            </option>
          ))}
        </select>
      </Field>
    </div>
  </div>
</div>
          </section>

          {/* ================================================= */}
          {/* ================================================= */}
          {/* TEMP TABLE LOAD STATUS */}
          {/* ================================================= */}

          {(isTempLoading || tempLoadError) && (
            <div
              className={
                "mt-2 flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-sm " +
                (tempLoadError
                  ? "border-[#F3C2C2] bg-[#FCECEC] text-[#B84A4A]"
                  : "border-[#DDE5DF] bg-[#F1F8F3] text-[#10673E]")
              }
            >
              {tempLoadError ? (
                <AlertTriangle size={14} className="shrink-0" />
              ) : (
                <Loader2 size={14} className="shrink-0 animate-spin" />
              )}

              <span className="min-w-0 flex-1">
                {tempLoadError ??
                  tempLoadLabel ??
                  "Loading the saved temp sale..."}
              </span>

              {tempLoadError && (
                <button
                  type="button"
                  onClick={retryLoadTempSales}
                  className="inline-flex items-center gap-1 rounded border border-current px-2 py-0.5 text-xs font-semibold transition hover:bg-black/5"
                >
                  <RefreshCw size={12} />
                  Retry
                </button>
              )}
            </div>
          )}

          {/* TEMP SALE SYNC WARNING */}
          {/* ================================================= */}

          {syncWarning && (
            <div
              className="
              mt-2
              flex
              shrink-0
              items-center
              gap-2
              rounded-md
              border
              border-[#E2BA48]
              bg-[#FFF8E5]
              px-3
              py-2
              text-sm
              text-[#8A6B00]
            "
            >
              <AlertTriangle size={14} className="shrink-0" />

              <span className="min-w-0 flex-1">{syncWarning}</span>

              <button
                type="button"
                onClick={() => setSyncWarning(null)}
                className="rounded p-0.5 transition hover:bg-black/5"
                title="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* ================================================= */}
          {/* LOOKUP WARNING — product / customer retrieval */}
          {/* ================================================= */}

          {warning && (
            <div
              className="
              mt-2
              flex
              shrink-0
              items-center
              gap-2
              rounded-md
              border
              border-[#E2BA48]
              bg-[#FFF8E5]
              px-3
              py-2
              text-sm
              text-[#8A6B00]
            "
            >
              <AlertTriangle size={14} className="shrink-0" />

              <span className="min-w-0 flex-1">{warning.message}</span>

              <button
                type="button"
                onClick={() => setWarning(null)}
                className="rounded p-0.5 transition hover:bg-black/5"
                title="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* ================================================= */}
          {/* PRODUCT TABLE */}
          {/* ================================================= */}

          <section
            className="
            flex
            min-h-0
            min-w-0
            flex-1
            flex-col
            overflow-hidden
            border
            border-[#DDE5DF]
            bg-white
          "
          >
            {
              /* <div
            className="
            flex
            h-9
            shrink-0
            items-center
            justify-between
            border-b
            border-[#DDE5DF]
            bg-[#F1F8F3]
            px-3
          "
          >
            <div
              className="
              flex
              items-center
              gap-2
            "
            >
              <ShoppingCart size={14} className="text-[#10673E]" />

              <span
                className="
                text-sm
                font-semibold
                text-[#10673E]
              "
              >
                Sale Items
              </span>

              <span
                className="
                rounded-full
                bg-[#E8F5ED]
                px-2
                py-0.5
                text-sm
                font-semibold
                text-[#66736B]
              "
              >
                {totalItems}
              </span>
            </div>

            <span
              className="
              text-sm
              text-[#66736B]
            "
            >
              {totalQty} units
            </span>
          </div> */

              <div
                className="
            min-h-0
            flex-1
            overflow-auto
          "
              >
                <table
                  className="
              w-full
              min-w-[850px]
              border-collapse
              text-sm
            "
                >
                  <thead
                    className="
                sticky
                top-0
                z-10
                bg-[#10673E]
                text-white
              "
                  >
                    <tr>
                      <th
                        className="
                    px-3
                    py-2.5
                    text-left
                    text-sm
                    font-semibold
                  "
                      >
                        Barcode
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-left
                    text-sm
                    font-semibold
                  "
                      >
                        Product
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-center
                    text-sm
                    font-semibold
                  "
                      >
                        Qty
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-right
                    text-sm
                    font-semibold
                  "
                      >
                        Unit Price
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-center
                    text-sm
                    font-semibold
                  "
                      >
                        Disc%
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-right
                    text-sm
                    font-semibold
                  "
                      >
                        Total
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-right
                    text-sm
                    font-semibold
                  "
                      >
                        Net Price
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-center
                    text-sm
                    font-semibold
                  "
                      >
                        SP
                      </th>

                      <th
                        className="
                    px-3
                    py-2.5
                    text-center
                    text-sm
                    font-semibold
                  "
                      >
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="
                        py-16
                        text-center
                      "
                        >
                          <div
                            className="
                        flex
                        flex-col
                        items-center
                        justify-center
                        text-[#9AA29C]
                      "
                          >
                            <ShoppingCart size={30} strokeWidth={1.5} />

                            <p
                              className="
                          mt-2
                          text-sm
                          font-medium
                        "
                            >
                              No products added
                            </p>

                            <p
                              className="
                          mt-1
                          text-sm
                        "
                            >
                              Scan a barcode to add products
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      products.map((product) => {
                        const total = product.qty * product.unitPrice;

                        const discountedTotal =
                          total - (total * product.disc) / 100;

                        return (
                          <tr
                            key={product.id}
                            className="
                            border-b
                            border-[#ECEFEA]
                            transition-colors
                            hover:bg-[#F1F8F3]
                          "
                          >
                            <td
                              className="
                            px-3
                            py-2.5
                            text-[#66736B]
                          "
                            >
                              {product.barcode}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            font-medium
                            text-[#17231D]
                          "
                            >
                              {product.prodName}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-center
                            font-medium
                          "
                            >
                              {product.qty}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-right
                          "
                            >
                              {product.unitPrice.toFixed(2)}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-center
                            text-[#66736B]
                          "
                            >
                              {product.disc}%
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-right
                            font-medium
                          "
                            >
                              {total.toFixed(2)}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-right
                            font-semibold
                            text-[#10673E]
                          "
                            >
                              {discountedTotal.toFixed(2)}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-center
                          "
                            >
                              {product.spCode || "-"}
                            </td>

                            <td
                              className="
                            px-3
                            py-2.5
                            text-center
                          "
                            >
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(product.id)}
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
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              /* TABLE SUMMARY */
            }

            <div
              className="
            grid
            shrink-0
            grid-cols-4
            border-t
            border-[#DDE5DF]
            bg-[#F1F8F3]
          "
            >
              <MiniSummary label="Items" value={totalItems} />

              <MiniSummary label="Quantity" value={totalQty} />

              <MiniSummary label="Gross Total" value={grossTotal.toFixed(2)} />

              <MiniSummary label="Sales Persons" value={totalSP} />
            </div>

            {/* ACTION BUTTONS */}

            <div
              className="
            flex
            shrink-0
            flex-wrap
            gap-1.5
            border-t
            border-[#DDE5DF]
            bg-white
            p-2
          "
            >
              <ActionButton
                icon={<Printer size={13} />}
                text={isPrintingSlip ? "Printing..." : "Ref Slip"}
                onClick={handleRefSlip}
                disabled={isPrintingSlip}
              />

              <ActionButton
                icon={<FileText size={13} />}
                text={isReprinting ? "Printing..." : "Reprint"}
                onClick={() => handleReprint(false)}
                disabled={isReprinting}
              />

              <ActionButton
                icon={<Gift size={13} />}
                text="Gift Bill"
                onClick={() => handleReprint(true)}
                disabled={isReprinting}
              />

              <ActionButton
                icon={<ArrowLeftRight size={13} />}
                text="Exchange"
                onClick={() => setIsExchangeOpen(true)}
              />

              <ActionButton
                icon={<Play size={13} />}
                text="Resume"
                onClick={() => setIsResumeModalOpen(true)}
              />

              <ActionButton icon={<Pause size={13} />} text={isPausing ? "Pausing..." : "Pause"} 
        onClick={handlePauseSale}
        disabled={isPausing} />

              <ActionButton
                icon={<Save size={13} />}
                text={isSaving ? "Saving..." : "Save [Alt+S]"}
                primary
                onClick={handleSaveSale}
                disabled={isSaving}
              />

              {saveNotice && (
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-1.5 text-sm font-medium ${
                    saveNotice.type === "success"
                      ? "border-[#B7E2C7] bg-[#E8F5ED] text-[#10673E]"
                      : "border-[#F3C2C2] bg-[#FCECEC] text-[#B84A4A]"
                  }`}
                >
                  {saveNotice.message}
                </span>
              )}
            </div>
          </section>

      </div>

      </div>

      <aside
          className="
            ml-2.5
            flex
            w-[300px]
            shrink-0
            flex-col
            overflow-hidden
            rounded-xl
            border
            border-[#DDE5DF]
            bg-white
            shadow-sm
          "
        >
          {/* TOTAL PAYABLE */}
          <div
            className="
            shrink-0
            rounded-t-xl
            bg-[#10673E]
            px-3
            py-2.5
            text-white
            shadow-md
          "
          >
            <div
              className="
              flex
              items-center
              justify-between
              text-[11px]
              font-semibold
              uppercase
              tracking-wide
              text-white/60
            "
            >
              <span>TOTAL PAYABLE</span>
              <span>BDT</span>
            </div>
            <div
              className="
              mt-0.5
              text-right
              text-xl
              font-bold
              tracking-tight
            "
            >
              {netPayable.toFixed(2)}
            </div>
          </div>

          {/* PAYMENT HEADER */}

          {/* <div
            className="
            flex
            h-9
            shrink-0
            items-center
            gap-2
            border-b
            border-[#DDE5DF]
            bg-[#F1F8F3]
            px-3
          "
          >
            <CreditCard size={14} className="text-[#10673E]" />

            <span
              className="
              text-sm
              font-semibold
              text-[#10673E]
            "
            >
              Payment
            </span>
          </div> */}

          <div
            className="
            p-3 space-y-3
          "
          >
            {/* SUMMARY */}

            <div
              className="
              divide-y
              divide-[#ECEFEA]
              rounded-lg
              border
              border-[#E3E7E0]
              bg-[#FAFBF9]
            "
            >
              <PaymentSummaryRow
                label="Total Price"
                value={grossTotal}
                strong
              />
              <PaymentSummaryRow
                label="Discounted Price"
                value={netPayableBeforeVat}
                strong
              />

              <PaymentSummaryRow
                label="Discount Amount"
                value={productDiscount + invoiceDiscountAmount}
                strong
              />

              {/* Credited by the Exchange modal, read-only for the cashier. */}
              <PaymentSummaryRow
                label="Exc. Amt"
                value={Number(excAmount)}
                strong
              />

              <PaymentSummaryRow label="Total VAT" value={netTotalVat} strong />

              {/* Refund Type & CS No — shown always, usable once an exchange
                  item is added to the sale. */}
              <div className="px-3 py-1.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#66736B]">
                      Refund Type
                    </label>
                    <select
                      value={refundType}
                      disabled={!hasExchangeReturn}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        setRefundType(nextType);
                        /* CS No only belongs to a slip refund — a cash refund
                           drops the number typed for the slip. */
                        if (nextType !== "Slip") {
                          setChangeRefNo("");
                        }
                      }}
                      className="h-8 w-full rounded-md border border-[#DDE5DF] bg-white px-2 text-sm outline-none focus:border-[#0E9351] disabled:cursor-not-allowed disabled:bg-[#F3F4F2] disabled:text-gray-400"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Slip">Slip</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#66736B]">
                      CS No
                    </label>
                    <input
                      type="text"
                      disabled={!hasExchangeReturn || refundType !== "Slip"}
                      value={changeRefNo}
                      onChange={(e) => setChangeRefNo(e.target.value)}
                      className="h-8 w-full rounded-md border border-[#DDE5DF] bg-white px-2 text-sm outline-none focus:border-[#0E9351] disabled:cursor-not-allowed disabled:bg-[#F3F4F2] disabled:text-gray-400"
                      placeholder={
                        !hasExchangeReturn
                          ? "Add exchange first"
                          : refundType === "Slip"
                            ? "CS No"
                            : "Select Slip first"
                      }
                    />
                  </div>
                </div>

               
              </div>

              <PaymentSummaryRow
                label="Total Received"
                value={totalReceived}
                labelClassName="text-[#0136ff]"
                valueClassName="text-[#0136ff]"
              />

              <PaymentSummaryRow
                label="Change"
                value={change}
                labelClassName="text-[#a90419]"
                valueClassName="text-[#a90419]"
              />

              <PaymentSummaryRow
                label="Due"
                value={due}
                labelClassName="text-[#fb0200]"
                valueClassName="text-[#fb0200]"
              />
            </div>

            {/* EXTRA FIELDS */}

            <div
              className="
              space-y-2.5
            "
            >
              {/* <CompactField label="Adjustment">
                <input
                  type="number"
                  value={adjustment}
                  onChange={(e) => setAdjustment(Number(e.target.value))}
                  className={smallInputClass}
                />
              </CompactField> */}

              <CompactField label="Remarks">
                <input
                  type="text"
                  className={smallInputClass}
                  placeholder="Optional"
                />
              </CompactField>

              <CompactField label="Cash">
                <input
                  type="text"
                  inputMode="decimal"
                  ref={cashInputRef}
                  value={cashInput}
                  onChange={(e) =>
                    setCashInput(sanitizeCashInput(e.target.value))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitCash();
                    }
                  }}
                  onBlur={commitCash}
                  title="Press Enter to apply the cash amount"
                  placeholder=""
                  className={`
                    h-9
                    w-full
                    rounded-md
                    border
                    bg-[#F1F8F3]
                    px-2.5
                    text-right
                    text-sm
                    font-semibold
                    text-[#10673E]
                    outline-none
                    ${
                      isCashPending
                        ? "border-[#E2BA48] ring-2 ring-[#E2BA48]/25"
                        : "border-[#B8C4B4] focus:border-[#0E9351] focus:ring-2 focus:ring-[#0E9351]/15"
                    }
                  `}
                />
              </CompactField>
            </div>

            {/* PAYMENT METHODS */}

            <div>
              <p
                className="
                mb-2.5
                text-xs
                font-semibold
                uppercase
                tracking-wide
                text-[#66736B]
              "
              >
                Payment Method
              </p>

              <div
                className="
                grid
                grid-cols-3
                gap-2
              "
              >
                <PaymentButton
                  icon={<CreditCard size={14} />}
                  text="Card"
                  onClick={() => setIsCardPaymentModalOpen(true)}
                />

                <PaymentButton
                  icon={<Smartphone size={14} />}
                  text="MFS"
                  onClick={() => setIsMfsPaymentModalOpen(true)}
                />

                <PaymentButton
                  icon={<Receipt size={14} />}
                  text="Slip"
                  onClick={() => setIsSlipPaymentModalOpen(true)}
                />

                <PaymentButton
                  icon={<Ticket size={14} />}
                  text="Voucher"
                  onClick={() => setIsVoucherPaymentModalOpen(true)}
                />
                <label></label>

                <label className="
                  flex
                  h-9
                  items-center
                  justify-center
                  gap-1.5
                  rounded-md
                  border
                  border-[#DDE5DF]
                  bg-[#ffffff]
                  px-1
                  text-sm
                  font-medium
                  text-[#10673E]
                  cursor-pointer
                  transition
                  hover:border-[#111111]
                  hover:bg-[#ffffff]
                "
                >
                  <input
                    type="checkbox"
                    checked={isGiftBill}
                    onChange={(e) => setIsGiftBill(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0E9351]"
                  />
                  <Gift size={14} />
                  Gift
                </label>
              </div>
            </div>
          </div>

          {/* COMPLETE SALE */}

          {/* <div
            className="
            mt-auto
            shrink-0
            border-t
            border-[#DDE5DF]
            bg-white
            p-2.5
          "
          >
            <button
              type="button"
              className="
                flex
                h-11
                w-full
                items-center
                justify-center
                gap-2
                rounded-md
                bg-[#0E9351]
                text-sm
                font-semibold
                text-white
                shadow-sm
                transition
                hover:bg-[#10673E]
                active:scale-[0.99]
              "
            >
              <Save size={16} />
              Complete Sale
            </button>
          </div> */}
        </aside>

      {/* ================================================= */}
      {/* MODALS */}
      {/* ================================================= */}

      <CardPaymentModal
      key={mfsModalResetKey}
        open={isCardPaymentModalOpen}
        onClose={() => setIsCardPaymentModalOpen(false)}
        onCardEntriesChange={setCardEntries}
        posMachineOptions={posMachineOptions}
      />

      <MfsPaymentModal
      key={mfsModalResetKey}
        open={isMfsPaymentModalOpen}
        onClose={() => setIsMfsPaymentModalOpen(false)}
        onMfsEntriesChange={setMfsEntries}
        channelOptions={mfsChannelOptions}
      />

      <SlipPaymentModal
      key={mfsModalResetKey}
        open={isSlipPaymentModalOpen}
        onClose={() => setIsSlipPaymentModalOpen(false)}
        onSlipEntriesChange={setSlipEntries}
        channelOptions={slipChannelOptions}
      />

      <VoucherPaymentModal
      key={mfsModalResetKey}
        open={isVoucherPaymentModalOpen}
        onClose={() => setIsVoucherPaymentModalOpen(false)}
        onVoucherEntriesChange={setVoucherEntries}
        channelOptions={voucherChannelOptions}
      />

      <PaymentModal
      key={mfsModalResetKey}
        open={isWalletOpen}
        title="Wallet Payment"
        amount={walletAmount}
        setAmount={setWalletAmount}
        onClose={() => setIsWalletOpen(false)}
      />

      <CustomerInfoModal
      key={mfsModalResetKey}
        open={isCustomerInfoOpen}
        onClose={() => setIsCustomerInfoOpen(false)}
        customer={customerInfo}
        onDiscountApplied={handleCustomerDiscountApplied}
      />

      <ResumeInvoiceModal
        open={isResumeModalOpen}
        onClose={() => setIsResumeModalOpen(false)}
        onLoad={handleResumeLoad}
      />

      {/* Kept mounted so the approved-return list is fetched when the screen
          loads and a loaded exchange survives closing the modal. */}
      <ExchangeModal
        open={isExchangeOpen}
        onClose={() => setIsExchangeOpen(false)}
        onExchange={handleExchange}
        onCancelExchange={handleCancelExchange}
        resetSignal={exchangeResetKey}
      />

      <ChangeDueModal
        open={changeModal !== null}
        amount={changeModal?.amount ?? 0}
        changeType={changeModal?.type ?? "Cash"}
        changeRefNo={changeModal?.refNo ?? ""}
        onClose={() => setChangeModal(null)}
      />

      {billData && (
        <BillReceipt
          saleData={billData.sale}
          items={billData.items}
          cashierName={
            billData.cashierName ??
            (user?.displayName || user?.username || "Cashier")
          }
          storeInfo={{ ...DEFAULT_STORE_INFO, logoUrl: "/logo-mini.png" }}
          giftCopy={billData.giftCopy}
          giftOnly={billData.giftOnly}
          creditSlip={slipData}
          autoPrint
          onClose={() => {
            setBillData(null);
            setSlipData(null);
          }}
        />
      )}

      {/* Ref Slip reprint: the slip is its own print job, with no bill. */}
      {slipPrint && (
        <CreditSlipPrintReceipt
          slip={slipPrint}
          storeInfo={{ ...DEFAULT_STORE_INFO, logoUrl: "/logo-mini.png" }}
          autoPrint
          onClose={() => setSlipPrint(null)}
        />
      )}

      {/* ================================================= */}
      {/* DELETE AUTHORIZATION MODAL */}
      {/* ================================================= */}

      {deleteAuthOpen && (
        <div
          className="
          fixed
          inset-0
          z-50
          flex
          items-center
          justify-center
          bg-black/40
          p-4
          backdrop-blur-[2px]
        "
        >
          <div
            className="
            w-full
            max-w-sm
            overflow-hidden
            rounded-xl
            border
            border-[#DDE5DF]
            bg-white
            shadow-2xl
          "
          >
            <div
              className="
              flex
              items-center
              justify-between
              border-b
              border-[#E6EAE3]
              px-5
              py-4
            "
            >
              <div>
                <p
                  className="
                  text-sm
                  font-semibold
                  uppercase
                  tracking-wider
                  text-[#66736B]
                "
                >
                  Authorization Required
                </p>

                <h2
                  className="
                  mt-0.5
                  text-lg
                  font-semibold
                  text-[#17231D]
                "
                >
                  Delete Product
                </h2>
              </div>

              <button
                type="button"
                onClick={handleDeleteCancel}
                className="
                  rounded-md
                  p-1.5
                  text-[#66736B]
                  transition
                  hover:bg-[#F1F8F3]
                  hover:text-[#10673E]
                "
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5">
              <label
                className="
                mb-2
                block
                text-sm
                font-medium
                text-[#66736B]
              "
              >
                Enter password to confirm deletion
              </label>

              <input
                autoFocus
                type="password"
                value={deletePassword}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleDeleteConfirm();
                }}
                onChange={(e) => {
                  setDeletePassword(e.target.value);
                  setDeleteError(false);
                }}
                className="
                  h-11
                  w-full
                  rounded-md
                  border
                  border-[#DDE5DF]
                  px-3
                  text-lg
                  font-semibold
                  text-[#17231D]
                  outline-none
                  focus:border-[#0E9351]
                  focus:ring-2
                  focus:ring-[#0E9351]/15
                "
              />

              {deleteError && (
                <p
                  className="
                  mt-2
                  text-sm
                  font-medium
                  text-[#B84A4A]
                "
                >
                  Incorrect password. Please try again.
                </p>
              )}

              <div
                className="
                mt-5
                flex
                justify-end
                gap-2
              "
              >
                <button
                  type="button"
                  onClick={handleDeleteCancel}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  className="
                    inline-flex
                    h-9
                    items-center
                    justify-center
                    gap-1.5
                    rounded-md
                    bg-[#B84A4A]
                    px-4
                    text-sm
                    font-semibold
                    text-white
                    transition
                    hover:bg-[#963838]
                    active:scale-[0.98]
                  "
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ======================================================
// CHANGE DUE MODAL
// ======================================================

interface ChangeDueModalProps {
  open: boolean;
  amount: number;
  changeType: string;
  changeRefNo: string;
  onClose: () => void;
}

function ChangeDueModal({
  open,
  amount,
  changeType,
  changeRefNo,
  onClose,
}: ChangeDueModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-sm overflow-hidden rounded-xl border border-[#DDE5DF] bg-white shadow-2xl">
        <div className="bg-[#10673E] px-5 py-4 text-white">
          <p className="text-sm font-semibold uppercase tracking-wider text-white/70">
            Sale Completed
          </p>
          <h2 className="mt-0.5 text-lg font-semibold">Change Due</h2>
        </div>

        <div className="px-5 py-6 text-center">
          <p className="text-sm font-medium text-[#66736B]">
            Return to customer
          </p>
          <p className="mt-1 text-4xl font-bold tracking-tight text-[#10673E]">
            ৳{amount.toFixed(2)}
          </p>
          <p className="mt-3 text-sm text-[#66736B]">
            Type:{" "}
            <span className="font-semibold text-[#17231D]">{changeType}</span>
            {changeRefNo ? (
              <>
                {" \u00b7 "}CS No:{" "}
                <span className="font-semibold text-[#17231D]">
                  {changeRefNo}
                </span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex justify-end border-t border-[#DDE5DF] bg-white px-5 py-4">
          <button type="button" onClick={onClose} className={primaryButtonClass}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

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
    <div>
      <label
        className="
        mb-1
        flex
        items-center
        gap-1
        text-sm
        font-semibold
        text-[#66736B]
      "
      >
        {icon}

        {label}
      </label>

      {children}
    </div>
  );
}

// ======================================================
// COMPACT FIELD
// ======================================================

interface CompactFieldProps {
  label: string;
  children: ReactNode;
}

function CompactField({ label, children }: CompactFieldProps) {
  return (
    <div
      className="
      grid
      grid-cols-[95px_1fr]
      items-center
      gap-2
    "
    >
      <span
        className="
        text-sm
        font-medium
        text-[#66736B]
      "
      >
        {label}
      </span>

      {children}
    </div>
  );
}

// ======================================================
// MINI SUMMARY
// ======================================================

interface MiniSummaryProps {
  label: string;
  value: string | number;
}

function MiniSummary({ label, value }: MiniSummaryProps) {
  return (
    <div
      className="
      flex
      items-center
      justify-between
      border-r
      border-[#E3E7E0]
      px-3
      py-1.5
      last:border-r-0
    "
    >
      <span
        className="
        text-sm
        font-medium
        uppercase
        tracking-wide
        text-[#8A938B]
      "
      >
        {label}
      </span>

      <span
        className="
        text-sm
        font-semibold
        text-[#10673E]
      "
      >
        {value}
      </span>
    </div>
  );
}

// ======================================================
// PAYMENT SUMMARY ROW
// ======================================================

interface PaymentSummaryRowProps {
  label: string;
  value: number;
  strong?: boolean;
  positive?: boolean;
  labelClassName?: string;
  valueClassName?: string;
  danger?: boolean;
}

function PaymentSummaryRow({
  label,
  value,
  strong = false,
  positive = false,
  danger = false,
  valueClassName = "",
  labelClassName = "",
}: PaymentSummaryRowProps) {
  return (
    <div
      className="
      flex
      items-center
      justify-between
      px-3
      py-1.5
    "
    >
      <span
        className={`
        text-sm
         ${strong ? "font-semibold" : "font-normal"}
        ${labelClassName || "text-[#66736B]"}
        `}
      >
        {label}
      </span>

      <span
        className={`
          text-sm
          ${strong ? "font-semibold" : "font-medium"}
         ${
           valueClassName
             ? valueClassName
             : positive
               ? "text-[#0E9351]"
               : danger
                 ? "text-[#B84A4A]"
                 : "text-[#17231D]"
         }
          ${valueClassName}
        `}
      >
        {value.toFixed(2)}
      </span>
    </div>
  );
}

// ======================================================
// ACTION BUTTON
// ======================================================

interface ActionButtonProps {
  icon: ReactNode;
  text: string;
  primary?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

function ActionButton({
  icon,
  text,
  primary = false,
  onClick,
  disabled = false,
}: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`
        ${primary ? primaryButtonClass : secondaryButtonClass}
        ${disabled ? "cursor-not-allowed opacity-60" : ""}
      `}
    >
      {icon}

      {text}
    </button>
  );
}

// ======================================================
// PAYMENT BUTTON
// ======================================================

interface PaymentButtonProps {
  icon: ReactNode;
  text: string;
  onClick: () => void;
}

function PaymentButton({ icon, text, onClick }: PaymentButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        flex
        h-9
        items-center
        justify-center
        gap-1
        rounded-md
        border
        border-[#DDE5DF]
        bg-[#F1F8F3]
        px-1
        text-sm
        font-medium
        text-[#10673E]
        transition
        hover:border-[#0E9351]
        hover:bg-[#E8F5ED]
        active:scale-[0.98]
      "
    >
      {icon}

      {text}
    </button>
  );
}

export default SaleEntry;
