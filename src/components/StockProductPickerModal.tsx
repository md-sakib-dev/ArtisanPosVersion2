import { useEffect, useState } from "react";
import { Boxes, Loader2, Plus, Search, X } from "lucide-react";

import type { CurrentStock } from "../api/currentStocksApi";

// ======================================================
// STYLES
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
// SEARCH VALUES
// ======================================================

/* Every field of a stock row, lower-cased, so one search box can match
   a barcode, a name, a category, a brand, a size, a qty or a price. */
function searchValues(product: CurrentStock): string[] {
  return [
    product.barcode,
    product.shortName,
    product.fullName,
    product.productGroup,
    product.productType,
    product.productCategory,
    product.productBrand,
    product.productSize,
    product.productStyle,
    product.productColor,
    product.productSeason,
    String(product.quantity),
    String(product.salesPrice),
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.toLowerCase());
}

// ======================================================
// PRODUCT PICKER MODAL
// ======================================================

interface StockProductPickerModalProps {
  open: boolean;
  products: CurrentStock[];
  loading: boolean;
  /** Text the search starts with on open (e.g. a scanned barcode). */
  initialQuery?: string;
  onPick: (product: CurrentStock) => void;
  onClose: () => void;
}

export default function StockProductPickerModal({
  open,
  products,
  loading,
  initialQuery = "",
  onPick,
  onClose,
}: StockProductPickerModalProps) {
  const [query, setQuery] = useState(initialQuery);

  /* Start each open from whatever is typed in the barcode field. */
  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
    }
  }, [open, initialQuery]);

  if (!open) {
    return null;
  }

  /* Only products that still have stock can be transferred / returned. */
  const inStock = products.filter((product) => product.quantity > 0);

  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  /* Every term has to appear in some field of the row. */
  const visibleProducts =
    terms.length === 0
      ? inStock
      : inStock.filter((product) => {
          const values = searchValues(product);

          return terms.every((term) =>
            values.some((value) => value.includes(term))
          );
        });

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
      style={{
        animation: "st-fade 150ms ease-out",
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="
          flex
          max-h-[82vh]
          w-full
          max-w-4xl
          flex-col
          overflow-hidden
          rounded-xl
          border
          border-[#DDE5DF]
          bg-white
          shadow-2xl
        "
        style={{
          animation: "st-pop 180ms ease-out",
        }}
      >
        {/* MODAL HEADER */}

        <div className="
          flex
          shrink-0
          items-center
          justify-between
          border-b
          border-[#E6EAE3]
          bg-[#F1F8F3]
          px-4
          py-3
        ">
          <div className="
            flex
            items-center
            gap-2
          ">
            <div className="
              flex
              h-7
              w-7
              items-center
              justify-center
              rounded-md
              bg-[#10673E]
              text-white
            ">
              <Boxes size={14} />
            </div>

            <div>
              <h2 className="
                text-sm
                font-semibold
                text-[#17231D]
              ">
                Select Product
              </h2>

              <p className="
                text-[9px]
                text-[#66736B]
              ">
                {inStock.length} products with stock
              </p>
            </div>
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
            <X size={18} />
          </button>
        </div>

        {/* PRODUCT SEARCH */}

        <div className="
          shrink-0
          border-b
          border-[#ECEFEA]
          bg-white
          px-4
          py-2
        ">
          <div className="relative">
            <Search
              size={13}
              className="
                pointer-events-none
                absolute
                left-2.5
                top-1/2
                -translate-y-1/2
                text-[#9AA29C]
              "
            />

            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search barcode, name, category, brand, size, color, qty, price..."
              className={`${smallInputClass} pl-8`}
            />
          </div>
        </div>

        {/* PRODUCT LIST */}

        <div className="
          min-h-0
          flex-1
          overflow-auto
        ">
          <table className="
            w-full
            min-w-[720px]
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
                  text-left
                  text-[10px]
                  font-semibold
                ">
                  Barcode
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-left
                  text-[10px]
                  font-semibold
                ">
                  Product Name
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-left
                  text-[10px]
                  font-semibold
                ">
                  Category
                </th>

                <th className="
                  px-3
                  py-2.5
                  text-left
                  text-[10px]
                  font-semibold
                ">
                  Brand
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
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center"
                  >
                    <div className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      text-[#9AA29C]
                    ">
                      <Loader2
                        size={26}
                        className="animate-spin"
                      />

                      <p className="
                        mt-2
                        text-xs
                        font-medium
                      ">
                        Loading products...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : visibleProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center"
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
                        No products with stock found
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                visibleProducts.map((product, index) => (
                  <tr
                    key={`${product.barcode}-${index}`}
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
                      font-mono
                      text-[11px]
                      text-[#66736B]
                    ">
                      {product.barcode}
                    </td>

                    <td className="
                      px-3
                      py-2
                      font-medium
                      text-[#17231D]
                    ">
                      {product.fullName || product.shortName}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-[#66736B]
                    ">
                      {product.productCategory || "—"}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-[#66736B]
                    ">
                      {product.productBrand || "—"}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-center
                      font-semibold
                      tabular-nums
                      text-[#10673E]
                    ">
                      {product.quantity}
                    </td>

                    <td className="
                      px-3
                      py-2
                      text-center
                    ">
                      <button
                        type="button"
                        onClick={() => onPick(product)}
                        className="
                          inline-flex
                          h-7
                          items-center
                          justify-center
                          gap-1
                          rounded-md
                          bg-[#0E9351]
                          px-2.5
                          text-[10px]
                          font-semibold
                          text-white
                          transition
                          hover:bg-[#10673E]
                          active:scale-[0.98]
                        "
                      >
                        <Plus size={12} />
                        Add
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* MODAL FOOTER */}

        <div className="
          flex
          shrink-0
          items-center
          justify-end
          gap-2
          border-t
          border-[#E6EAE3]
          bg-[#FAFBF9]
          px-4
          py-2.5
        ">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButtonClass}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
