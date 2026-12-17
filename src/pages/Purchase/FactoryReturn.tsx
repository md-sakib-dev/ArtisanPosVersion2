import {
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Factory,
  Hash,
  Loader2,
  Package,
  Plus,
  RotateCcw,
  Save,
  Search,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  getCurrentStockByBarcode,
  type CurrentStock,
} from "../../api/currentStockApi";
import {
  getFactoryReturns,
  saveFactoryReturn,
  type FactoryReturnDetailDto,
} from "../../api/factoryReturnApi";
import { getBranches, type Branch } from "../../api/branchApi";
import {
  getCurrentStocks,
  type CurrentStock as StockListRow,
} from "../../api/currentStocksApi";
import StockProductPickerModal from "../../components/StockProductPickerModal";
import StockTransferChallan, {
  type ChallanData,
  type ChallanItem,
} from "../../components/StockTransferChallan";
import { useAuth } from "../../contexts/AuthContext";


// ======================================================
// TYPES
// ======================================================

/** Product info shown on the page — mapped from the CurrentStock API. */
interface FactoryProduct {
  productId: number;
  barcode: string;
  shortName: string;
  fullName: string;
  stockQty: number;
  /* Attributes printed on the factory return challan. */
  group?: string;
  type?: string;
  category?: string;
  style?: string;
  brand?: string;
  size?: string;
  color?: string;
  price?: number;
}

interface ReturnItem extends FactoryProduct {
  id: number;
  returnQty: number;
}

/** Map a CurrentStock API row onto the page's product shape. */
function toFactoryProduct(stock: CurrentStock): FactoryProduct {
  return {
    productId: stock.productId,
    barcode: stock.barcode,
    shortName: stock.shortName,
    fullName: stock.fullName,
    stockQty: stock.quantity,
    group: stock.productGroup ?? "",
    type: stock.productType ?? "",
    category: stock.productCategory ?? "",
    style: stock.productStyle ?? "",
    brand: stock.productBrand ?? "",
    size: stock.productSize ?? "",
    color: stock.productColor ?? "",
    price: stock.salesPrice,
  };
}

type Toast =
  | {
      message: string;
      type: "success" | "error";
    }
  | null;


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
`;

const readOnlyInputClass = `
  h-8
  w-full
  rounded-md
  border
  border-[#E3E7E0]
  bg-[#F6F8F5]
  px-2.5
  text-xs
  font-medium
  text-[#66736B]
  outline-none
`;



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
    <div className="min-w-0">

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
// FACTORY RETURN (MAIN)
// ======================================================

function FactoryReturn() {

  /* Logged-in user — outFromBranchId is taken from the login branch. */
  const { user } = useAuth();

  const myBranchId = user?.branchId ?? 0;

  /* Branch records — the challan prints this branch's name and VAT no. */
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    let cancelled = false;

    getBranches()
      .then((response) => {
        if (!cancelled) setBranches(response.data ?? []);
      })
      .catch((error) => {
        console.error("Failed to load branches:", error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ====================================================
  // PRODUCT ENTRY STATE
  // ====================================================

  const [returnFor, setReturnFor] =
    useState("");

  const [barcodeInput, setBarcodeInput] =
    useState("");

  const [returnQtyInput, setReturnQtyInput] =
    useState("1");

  const [foundProduct, setFoundProduct] =
    useState<FactoryProduct | null>(null);

  /* True while GET /CurrentStocks/by-barcode is in flight */
  const [adding, setAdding] = useState(false);

  /* True while POST /FactoryReturns is in flight */
  const [saving, setSaving] = useState(false);

  const barcodeRef =
    useRef<HTMLInputElement>(null);


  // ====================================================
  // ITEMS STATE
  // ====================================================

  const [items, setItems] =
    useState<ReturnItem[]>([]);

  const [nextId, setNextId] = useState(1);

  const [remarks, setRemarks] =
    useState("");


  // ====================================================
  // UI STATE
  // ====================================================

  /* Challan snapshot — set on save (printed) or on View Challan. */
  const [challanData, setChallanData] =
    useState<ChallanData | null>(null);

  const [challanAutoPrint, setChallanAutoPrint] =
    useState(false);

  const [toast, setToast] = useState<Toast>(null);

  /* Product picker modal (Search button) */
  const [isProductModalOpen, setIsProductModalOpen] =
    useState(false);

  const [stockList, setStockList] =
    useState<StockListRow[]>([]);

  const [stockListLoading, setStockListLoading] =
    useState(false);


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
  // BARCODE INPUT (product info fills after Add
  // fetches GET /api/CurrentStocks/by-barcode)
  // ====================================================

  const handleBarcodeChange = (
    value: string
  ) => {

    setBarcodeInput(value);

    /* Reset the auto-filled product info when the
       barcode no longer matches the fetched one. */
    setFoundProduct((current) =>
      current && current.barcode === value.trim()
        ? current
        : null
    );
  };


  // ====================================================
  // ADD ITEM — fetch stock by barcode, validate the
  // requested qty against the current stock, then fill
  // the fields and stage the row in the table.
  // ====================================================

  const handleAdd = async () => {

    if (adding) {
      return;
    }

    const code = barcodeInput.trim();

    if (!code) {
      showToast(
        "Enter or scan a product barcode",
        "error"
      );
      return;
    }

    const quantity =
      Math.floor(Number(returnQtyInput) || 0);

    if (quantity <= 0) {
      showToast(
        "Return quantity must be greater than 0",
        "error"
      );
      return;
    }

    setAdding(true);

    try {

      /* GET /api/CurrentStocks/by-barcode/{barcode} */
      const res = await getCurrentStockByBarcode(
        code
      );

      if (!res.success || !res.data) {
        setFoundProduct(null);
        showToast(
          res.message || "Product not found in current stock",
          "error"
        );
        return;
      }

      const product = toFactoryProduct(res.data);

      /* Qty must match or be less than the current stock */
      if (quantity > product.stockQty) {
        showToast(
          `Only ${product.stockQty} in stock — cannot return ${quantity}`,
          "error"
        );
        return;
      }

      /* Existing row for the same barcode → merged qty
         must also stay within the current stock. */
      const existingItem = items.find(
        (item) => item.barcode === product.barcode
      );

      if (
        existingItem &&
        existingItem.returnQty + quantity > product.stockQty
      ) {
        showToast(
          `Total return (${existingItem.returnQty + quantity}) exceeds current stock (${product.stockQty})`,
          "error"
        );
        return;
      }

      /* Fill the auto-populated fields */
      setFoundProduct(product);

      /* Stage / merge the row in the table */
      if (existingItem) {
        setItems((previousItems) =>
          previousItems.map((item) =>
            item.barcode === product.barcode
              ? {
                  ...item,
                  returnQty: item.returnQty + quantity,
                }
              : item
          )
        );
      } else {
        setItems((previousItems) => [
          ...previousItems,
          {
            ...product,
            id: nextId,
            returnQty: quantity,
          },
        ]);
      }

      setNextId((id) => id + 1);
      setBarcodeInput("");
      setReturnQtyInput("1");

      showToast(
        `${quantity} added to return — ${product.fullName}`,
        "success"
      );

      barcodeRef.current?.focus();

    } catch (err) {

      const anyErr = err as {
        response?: {
          status?: number;
          data?: { message?: string };
        };
      };

      setFoundProduct(null);

      showToast(
        anyErr?.response?.data?.message ||
          (anyErr?.response?.status === 404
            ? "Product not found in current stock"
            : "Stock lookup failed. Please try again."),
        "error"
      );

    } finally {
      setAdding(false);
    }
  };


  // ====================================================
  // PRODUCT PICKER — GET /api/CurrentStocks
  // ====================================================

  const openProductPicker = async () => {

    setIsProductModalOpen(true);
    setStockListLoading(true);

    try {
      const response = await getCurrentStocks();

      if (response.success && Array.isArray(response.data)) {
        setStockList(response.data);
      } else {
        setStockList([]);
        showToast(
          response.message || "Failed to load the product list",
          "error"
        );
      }
    } catch (error) {
      console.error("Failed to load the product list:", error);
      setStockList([]);
      showToast(
        "Failed to load the product list",
        "error"
      );
    } finally {
      setStockListLoading(false);
    }
  };


  // ====================================================
  // PICK PRODUCT — fills barcode + product fields
  // ====================================================

  const handlePickProduct = (stock: StockListRow) => {

    setBarcodeInput(stock.barcode);

    /* Barcode / name / stock read from foundProduct. */
    setFoundProduct({
      productId: stock.productId,
      barcode: stock.barcode,
      shortName: stock.shortName,
      fullName: stock.fullName,
      stockQty: stock.quantity,
      group: stock.productGroup ?? "",
      type: stock.productType ?? "",
      category: stock.productCategory ?? "",
      style: stock.productStyle ?? "",
      brand: stock.productBrand ?? "",
      size: stock.productSize ?? "",
      color: stock.productColor ?? "",
      price: stock.salesPrice,
    });

    setIsProductModalOpen(false);

    showToast(
      `${stock.fullName || stock.shortName} selected — set the qty and press Add`,
      "success"
    );
  };


  // ====================================================
  // REMOVE ITEM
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

  const totalReturnQty = items.reduce(
    (total, item) =>
      total + item.returnQty,
    0
  );


  // ====================================================
  // CHALLAN — branch details, items & number
  // ====================================================

  const sourceBranch = branches.find(
    (branch) => branch.branchId === myBranchId
  );

  const branchName = sourceBranch?.branchName ?? "";
  const vatRegNo = sourceBranch?.vatRegNo ?? "";

  const isoDate = (date: Date): string =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

  const buildChallanItems = (
    sourceItems: ReturnItem[]
  ): ChallanItem[] =>
    sourceItems.map((item) => ({
      barcode: item.barcode,
      group: item.group ?? "",
      type: item.type ?? "",
      category: item.category ?? "",
      style: item.style ?? "",
      brand: item.brand ?? "",
      size: item.size ?? "",
      color: item.color ?? "",
      price: item.price ?? 0,
      qty: item.returnQty,
    }));

  const buildChallanData = (
    challanNo: string,
    sourceItems: ReturnItem[]
  ): ChallanData => ({
    challanNo,
    challanDate: isoDate(new Date()),
    branchName,
    vatRegNo,
    items: buildChallanItems(sourceItems),
    preparedBy: user?.displayName || user?.username || "",
    title: "FACTORY RETURN CHALLAN",
  });

  /* Challan number from the save response. The backend generates the
     reference number, so when the response carries none the newest
     factory return of this branch is read back from the list. */
  const resolveChallanNo = async (
    saved: unknown,
    draft = false
  ): Promise<string> => {
    const now = new Date();

    const fallback = `FR-${isoDate(now).replace(/-/g, "")}${
      draft ? "-DRAFT" : ""
    }`;

    /* A preview needs no real number — skip the lookup entirely. */
    if (draft) {
      return fallback;
    }

    if (saved && typeof saved === "object") {
      const row = saved as Record<string, unknown>;

      for (const key of ["referenceNumber", "challanNo", "recordNo", "code"]) {
        const value = row[key];

        if (typeof value === "string" && value.trim()) {
          return value.trim();
        }
      }
    }

    try {
      const list = await getFactoryReturns();

      const latest = list.data
        .filter(
          (row) =>
            row.outToBranchId === 1 &&
            row.outFromBranchId === myBranchId
        )
        .sort(
          (a, b) =>
            new Date(b.outDate).getTime() -
            new Date(a.outDate).getTime()
        )[0];

      if (latest?.referenceNumber?.trim()) {
        return latest.referenceNumber.trim();
      }
    } catch (error) {
      console.error(
        "Could not read the saved factory return number:",
        error
      );
    }

    return fallback;
  };

  const closeChallan = useCallback(() => {
    setChallanData(null);
    setChallanAutoPrint(false);
  }, []);


  // ====================================================
  // SAVE — POST /api/FactoryReturns
  // outFromBranchId = logged-in user's branch,
  // outToBranchId = 1 (factory)
  // ====================================================

  const handleSave = async () => {

    if (saving) {
      return;
    }

    if (items.length === 0) {
      showToast(
        "No items staged for return",
        "error"
      );
      return;
    }

    if (!returnFor) {
      showToast(
        "Select a return for first",
        "error"
      );
      return;
    }

    const details: FactoryReturnDetailDto[] = items.map((item) => ({
      productId: item.productId,
      barcode: item.barcode,
      sentQty: item.returnQty,
    }));

    const payload = {
      master: {
        productOutType: returnFor,
        outFromBranchId: user?.branchId ?? 0,
        outToBranchId: 1,
        outDate: new Date().toISOString(),
        remarks: remarks.trim(),
      },
      details,
    };

    setSaving(true);

    try {

      const res = await saveFactoryReturn(payload);

      if (!res.success) {
        showToast(
          res.message || "Failed to save factory return",
          "error"
        );
        return;
      }

      showToast(
        res.message ||
          `Return saved — ${items.length} items (${totalReturnQty} units)`,
        "success"
      );

      /* Print the challan for the saved return, then clear the form. */
      const challanNo = await resolveChallanNo(res as unknown);

      setChallanData(buildChallanData(challanNo, items));
      setChallanAutoPrint(true);

      /* Clear the form after a successful save */
      setItems([]);
      setBarcodeInput("");
      setReturnQtyInput("1");
      setFoundProduct(null);
      setRemarks("");
      setReturnFor("");

      barcodeRef.current?.focus();

    } catch (err) {

      const anyErr = err as {
        response?: { data?: { message?: string } };
      };

      showToast(
        anyErr?.response?.data?.message ||
          "Failed to save factory return. Please try again.",
        "error"
      );

    } finally {
      setSaving(false);
    }
  };


  // ====================================================
  // VIEW CHALLAN
  // ====================================================

  const handleViewChallan = () => {

    if (items.length === 0) {
      showToast(
        "Add items before viewing the challan",
        "error"
      );
      return;
    }

    if (!returnFor) {
      showToast(
        "Select a return for first",
        "error"
      );
      return;
    }

    /* Preview only — the number is issued once the return is saved. */
    void resolveChallanNo(null, true).then((challanNo) => {
      setChallanData(buildChallanData(challanNo, items));
      setChallanAutoPrint(false);
    });
  };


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

      <style>{`
        @keyframes fr-fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fr-pop {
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


      {/* ================================================= */}
      {/* PAGE HEADER */}
      {/* ================================================= */}

      <header className="
        flex
        shrink-0
        flex-wrap
        items-center
        justify-between
        gap-2
        border-b
        border-[#DDE5DF]
        bg-white
        px-[clamp(8px,1vw,16px)]
        py-2
        shadow-[0_1px_2px_rgba(35,42,35,0.06)]
      ">

        <div className="
          flex
          items-center
          gap-2
        ">

          <div className="
            flex
            h-8
            w-8
            items-center
            justify-center
            rounded-md
            bg-[#10673E]
            text-white
          ">
            <Factory size={16} />
          </div>

          <div>

            <h1 className="
              text-sm
              font-semibold
              leading-none
              text-[#17231D]
            ">
              Factory Return
            </h1>

            <p className="
              mt-0.5
              text-[9px]
              text-[#66736B]
            ">
              Return goods to factory /
              supplier
            </p>

          </div>

        </div>

        <span className="
          hidden
          items-center
          gap-1.5
          rounded-full
          bg-[#E8F5ED]
          px-2.5
          py-1
          text-[9px]
          font-semibold
          text-[#66736B]
          sm:inline-flex
        ">
          <RotateCcw size={11} />
          {items.length} items staged
        </span>

      </header>


      {/* ================================================= */}
      {/* PRODUCT ENTRY GRID */}
      {/* ================================================= */}

      <section className="
        shrink-0
        border-b
        border-[#DDE5DF]
        bg-white
        px-[clamp(8px,1vw,16px)]
        py-2.5
      ">

        {/* ROW 1 — ENTRY CONTROLS */}

        <div className="
          grid
          grid-cols-1
          gap-2
          sm:grid-cols-2
          xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,0.7fr)_auto]
        ">

          <Field
            label="Return For"
            icon={<ArrowLeftRight size={13} />}
          >

            <select
              value={returnFor}
              onChange={(e) =>
                setReturnFor(e.target.value)
              }
              className={`
                ${smallInputClass}
                ${
                  returnFor
                    ? ""
                    : "text-[#9AA29C]"
                }
              `}
            >
              <option value="" disabled>
                Select return for
              </option>

            <option value="WAREHOUSE">
                Warehouse
              </option>
              <option value="PRICING">
                Pricing
              </option>           
            </select>

          </Field>


          <Field
            label="Product Barcode"
            icon={<Hash size={13} />}
          >

            <input
              ref={barcodeRef}
              value={barcodeInput}
              onChange={(e) =>
                handleBarcodeChange(
                  e.target.value
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAdd();
                }
              }}
              disabled={adding}
              className={`
                ${smallInputClass}
                font-mono
              `}
              placeholder="Scan or type barcode"
            />

          </Field>


          <Field
            label="Return Quantity"
            icon={<RotateCcw size={13} />}
          >

            <input
              type="number"
              min={1}
              value={returnQtyInput}
              onChange={(e) =>
                setReturnQtyInput(
                  e.target.value
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAdd();
                }
              }}
              className={`
                ${smallInputClass}
                text-center
                tabular-nums
              `}
            />

          </Field>


          <div className="
            flex
            items-end
            gap-1.5
          ">

            <button
              type="button"
              onClick={handleAdd}
              disabled={adding}
              className="
                inline-flex
                h-8
                items-center
                justify-center
                gap-1
                rounded-md
                bg-[#0E9351]
                px-3
                text-[10px]
                font-semibold
                text-white
                transition
                hover:bg-[#10673E]
                active:scale-[0.98]
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {adding ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Plus size={13} />
              )}
              Add
            </button>

            <button
              type="button"
              onClick={() => void openProductPicker()}
              className="
                inline-flex
                h-8
                items-center
                justify-center
                gap-1
                rounded-md
                border
                border-[#DDE5DF]
                bg-white
                px-3
                text-[10px]
                font-semibold
                text-[#10673E]
                transition
                hover:border-[#0E9351]
                hover:bg-[#F1F8F3]
                active:scale-[0.98]
              "
            >
              <Search size={13} />
              SEARCH
            </button>

          </div>

        </div>


        {/* ROW 2 — AUTO-POPULATED PRODUCT INFO */}

        <div className="
          mt-2
          grid
          grid-cols-1
          gap-2
          md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_minmax(0,0.7fr)]
        ">

          <Field
            label="Product Name"
            icon={<Package size={13} />}
          >

            <input
              readOnly
              value={
                foundProduct?.fullName ?? "—"
              }
              className={`
                ${readOnlyInputClass}
                ${
                  foundProduct
                    ? "text-[#17231D]"
                    : ""
                }
              `}
            />

          </Field>


          <Field
            label="Short Name"
            icon={<ClipboardList size={13} />}
          >

            <input
              readOnly
              value={
                foundProduct?.shortName ?? "—"
              }
              className={readOnlyInputClass}
            />

          </Field>


          <Field
            label="Stock Quantity"
            icon={<Boxes size={13} />}
          >

            <input
              readOnly
              value={
                foundProduct
                  ? `${foundProduct.stockQty}`
                  : "—"
              }
              className={`
                ${readOnlyInputClass}
                text-center
                ${
                  foundProduct
                    ? "font-semibold text-[#10673E]"
                    : ""
                }
              `}
            />

          </Field>

        </div>

      </section>


      {/* ================================================= */}
      {/* RETURN ITEMS TABLE */}
      {/* ================================================= */}

      <section className="
        flex
        min-h-0
        min-w-0
        flex-1
        flex-col
        overflow-hidden
        border-b
        border-[#DDE5DF]
        bg-white
      ">

        {/* TABLE HEADER STRIP */}

        <div className="
          flex
          h-9
          shrink-0
          items-center
          justify-between
          border-b
          border-[#DDE5DF]
          bg-[#F1F8F3]
          px-[clamp(8px,1vw,16px)]
        ">

          <div className="
            flex
            items-center
            gap-2
          ">

            <RotateCcw
              size={14}
              className="text-[#10673E]"
            />

            <span className="
              text-xs
              font-semibold
              text-[#10673E]
            ">
              Return Items
            </span>

            <span className="
              rounded-full
              bg-[#E8F5ED]
              px-2
              py-0.5
              text-[9px]
              font-semibold
              text-[#66736B]
            ">
              {items.length}
            </span>

          </div>

          <span className="
            text-[10px]
            text-[#66736B]
          ">
            {totalReturnQty} units
          </span>

        </div>


        {/* TABLE SCROLL AREA */}

        <div className="
          min-h-0
          flex-1
          overflow-auto
        ">

          <table className="
            w-full
            min-w-[760px]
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
                  px-3
                  py-2.5
                  text-center
                  text-[10px]
                  font-semibold
                ">
                  Sl No
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-left
                  text-[10px]
                  font-semibold
                ">
                  Product Barcode
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-left
                  text-[10px]
                  font-semibold
                ">
                  Product Name (Full)
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-center
                  text-[10px]
                  font-semibold
                ">
                  Stock Qty
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-center
                  text-[10px]
                  font-semibold
                ">
                  Return Qty
                </th>

                <th className="
                  px-3
                  py-2.5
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
                    className="
                      py-14
                      text-center
                    "
                  >

                    <div className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      text-[#9AA29C]
                    ">

                      <Boxes
                        size={30}
                        strokeWidth={1.5}
                      />

                      <p className="
                        mt-2
                        text-xs
                        font-medium
                      ">
                        No items staged for return
                      </p>

                      <p className="
                        mt-1
                        text-[10px]
                      ">
                        Scan a barcode and press
                        Add to stage items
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
                      px-3
                      py-2
                      text-center
                      tabular-nums
                      text-[#8A938B]
                    ">
                      {index + 1}
                    </td>

                    <td className="
                      px-3
                      py-2
                      font-mono
                      text-[11px]
                      text-[#66736B]
                    ">
                      {item.barcode}
                    </td>

                    <td className="
                      px-3
                      py-2
                      font-medium
                      text-[#17231D]
                    ">
                      {item.fullName}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-center
                      font-medium
                      tabular-nums
                      text-[#66736B]
                    ">
                      {item.stockQty}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-center
                      font-semibold
                      tabular-nums
                      text-[#10673E]
                    ">
                      {item.returnQty}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-center
                    ">

                      <button
                        type="button"
                        onClick={() =>
                          handleRemove(item.id)
                        }
                        title="Remove item"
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
                        <X size={14} />
                      </button>

                    </td>

                  </tr>
                ))

              )}

            </tbody>

          </table>

        </div>

      </section>


      {/* ================================================= */}
      {/* BOTTOM ACTION SECTION */}
      {/* ================================================= */}

      <footer className="
        flex
        shrink-0
        flex-wrap
        items-end
        justify-between
        gap-2
        bg-white
        px-[clamp(8px,1vw,16px)]
        py-2.5
      ">

        {/* REMARKS */}

        <div className="
          min-w-0
          flex-1
        ">

          <label className="
            mb-1
            flex
            items-center
            gap-1
            text-[10px]
            font-semibold
            text-[#66736B]
          ">
            Remarks
          </label>

          <textarea
            value={remarks}
            onChange={(e) =>
              setRemarks(e.target.value)
            }
            rows={2}
            placeholder="Add return notes (optional)"
            className="
              h-14
              w-full
              resize-none
              rounded-md
              border
              border-[#DDE5DF]
              bg-white
              px-2.5
              py-1.5
              text-xs
              text-[#17231D]
              outline-none
              transition
              placeholder:text-[#9AA29C]
              focus:border-[#0E9351]
              focus:ring-2
              focus:ring-[#0E9351]/15
            "
          />

        </div>


        {/* ACTION BUTTONS */}

        <div className="
          flex
          shrink-0
          items-end
          gap-1.5
        ">

          <button
            type="button"
            onClick={handleViewChallan}
            className="
              inline-flex
              h-14
              items-center
              justify-center
              gap-2
              rounded-md
              border
              border-[#DDE5DF]
              bg-white
              px-5
              text-xs
              font-semibold
              text-[#10673E]
              transition
              hover:border-[#0E9351]
              hover:bg-[#F1F8F3]
              active:scale-[0.98]
            "
          >
            <ClipboardList size={15} />
            View Challan
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="
              inline-flex
              h-14
              items-center
              justify-center
              gap-2
              rounded-md
              bg-[#0E9351]
              px-7
              text-sm
              font-semibold
              text-white
              shadow-sm
              transition
              hover:bg-[#10673E]
              active:scale-[0.99]
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? "Saving..." : "Save"}
          </button>

        </div>

      </footer>


      {/* ================================================= */}
      {/* VIEW CHALLAN MODAL */}
      {/* ================================================= */}

      <StockProductPickerModal
        open={isProductModalOpen}
        products={stockList}
        loading={stockListLoading}
        initialQuery={barcodeInput}
        onPick={handlePickProduct}
        onClose={() =>
          setIsProductModalOpen(false)
        }
      />


      {challanData && (
        <StockTransferChallan
          data={challanData}
          autoPrint={challanAutoPrint}
          onClose={closeChallan}
        />
      )}


      {/* ================================================= */}
      {/* TOAST */}
      {/* ================================================= */}

      {toast && (
        <div className="
          fixed
          bottom-8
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

export default FactoryReturn;
