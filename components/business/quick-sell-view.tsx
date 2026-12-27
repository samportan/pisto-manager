"use client";

import * as React from "react";
import { ChevronUp, House, Minus, ScanBarcode, Search, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { toast as sonner } from "sonner";

import { AddSaleForm } from "@/components/business/add-sale-form";
import {
  BarcodeScanPanel,
  ScanLog,
  type ScanLogItem,
} from "@/components/business/barcode-scan-panel";
import { LineQty } from "@/components/business/document-lines";
import { SellSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, LoadState } from "@/components/ui/load-state";
import { PendingLabel } from "@/components/ui/pending-label";
import { SegmentedControl } from "@/components/ui/segmented";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAppToast } from "@/hooks/useAppToast";
import { useContacts } from "@/hooks/useContacts";
import { useHardwareBarcodeScan } from "@/hooks/useHardwareBarcodeScan";
import { useHouseUse } from "@/hooks/useHouseUse";
import { useProducts } from "@/hooks/useProducts";
import { useSales } from "@/hooks/useSales";
import { useSellScores, type SellScores } from "@/hooks/useSellScores";
import { useT } from "@/hooks/useTranslations";
import { playScanErrorSound, playScanSuccessSound } from "@/lib/barcode/scan-feedback";
import type { Product } from "@/lib/db/products";
import type { PaymentMethod } from "@/lib/db/sales";
import { formatMoneyDisplay } from "@/lib/format-money";
import { multiplyMoney, sumMoney } from "@/lib/money";
import { filterProductsForPicker, findProductByCode } from "@/lib/product-search";
import {
  rankProducts,
  setCartQuantity,
  type Cart,
} from "@/lib/quick-sell";
import { isOutOfStock } from "@/lib/stock";
import { isDecimalUom, validateQuantity } from "@/lib/uom";
import { cn } from "@/lib/utils";

type Mode = "sale" | "house";

const TILES_SHOWN = 30;
const EMPTY_CART: Cart = new Map();
const CANCELLED_TOAST = "sell-cancelled";
/** After the last unit goes, its button does too: a quick extra tap must not add it back. */
const REMOVED_GUARD_MS = 500;

export function QuickSellView({ initialMode }: { initialMode: Mode }) {
  const { products, isLoading, error, refetch } = useProducts({ fresh: true });
  const scores = useSellScores(products);

  return (
    <LoadState
      loading={isLoading || (products.length > 0 && !scores)}
      error={error}
      onRetry={() => void refetch()}
      skeleton={<SellSkeleton />}
    >
      {products.length === 0 ? (
        <NothingToSell />
      ) : scores ? (
        <QuickSell initialMode={initialMode} products={products} initialScores={scores} />
      ) : null}
    </LoadState>
  );
}

function NothingToSell() {
  const { t } = useT();
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6">
      <EmptyState
        title={t("business.noProducts")}
        body={t("business.sellNoProductsHint")}
        action={
          <Button size="lg" render={<Link href="/dashboard/business/products" />}>
            {t("business.newProduct")}
          </Button>
        }
      />
    </div>
  );
}

function QuickSell({
  initialMode,
  products,
  initialScores,
}: {
  initialMode: Mode;
  products: Product[];
  initialScores: SellScores;
}) {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const { createSaleWithItems, isCreating } = useSales();
  const { recordHouseUse, isRecording } = useHouseUse();
  const { contacts } = useContacts();
  const saving = isCreating || isRecording;

  // Frozen on open: tiles must not move under the finger after each sale.
  const [{ sold: soldScore, unsold: unsoldScore }] = React.useState(initialScores);

  const [mode, setMode] = React.useState<Mode>(initialMode);
  const [cart, setCart] = React.useState<Cart>(EMPTY_CART);
  const [query, setQuery] = React.useState("");
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [fullForm, setFullForm] = React.useState(false);
  const [scannerOpen, setScannerOpen] = React.useState(false);
  const [scanLog, setScanLog] = React.useState<ScanLogItem[]>([]);
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("cash");
  // A second tap can arrive before React disables the button.
  const submitting = React.useRef(false);
  const lastRemoved = React.useRef({ id: "", at: 0 });

  const house = mode === "house";
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });

  const active = React.useMemo(() => products.filter((p) => p.is_active), [products]);
  const ranked = React.useMemo(
    () =>
      house
        ? rankProducts(active, unsoldScore, soldScore)
        : rankProducts(active, soldScore),
    [active, house, soldScore, unsoldScore]
  );
  const matches = filterProductsForPicker(ranked, query);
  const tiles = matches.slice(0, TILES_SHOWN);

  const lines = [...cart].flatMap(([id, quantity]) => {
    const product = products.find((p) => p.id === id);
    return product
      ? [{ product, quantity, total: multiplyMoney(quantity, Number(product.sale_price)) }]
      : [];
  });
  const total = sumMoney(...lines.map((line) => line.total));
  const countOf = (count: number) =>
    t(count === 1 ? "business.productCountOne" : "business.productCount", { count });

  function add(product: Product): boolean {
    const wanted = (cart.get(product.id) ?? 0) + 1;
    if (isOutOfStock(product)) {
      toast.error("business.errorSoldOut", { name: product.name });
      return false;
    }
    if (wanted > Number(product.stock)) {
      toast.error("business.errorInsufficientStock", {
        name: product.name,
        stock: String(product.stock),
      });
      return false;
    }
    if (!house && Number(product.sale_price) <= 0) {
      toast.error("business.sellNoPrice", { name: product.name });
      return false;
    }
    setCart(setCartQuantity(cart, product.id, wanted));
    sonner.dismiss(CANCELLED_TOAST);
    return true;
  }

  function handleTileTap(product: Product, at: number) {
    const { id, at: removedAt } = lastRemoved.current;
    if (id === product.id && at - removedAt < REMOVED_GUARD_MS) return;
    add(product);
  }

  function removeOne(product: Product, at: number) {
    const left = (cart.get(product.id) ?? 0) - 1;
    if (left <= 0) lastRemoved.current = { id: product.id, at };
    setCart(setCartQuantity(cart, product.id, left));
  }

  function handleScan(code: string) {
    const product = findProductByCode(active, code, { activeOnly: true });
    const added = product ? add(product) : false;
    if (added) playScanSuccessSound();
    else playScanErrorSound();
    const entry: ScanLogItem = {
      id: crypto.randomUUID(),
      tone: added ? "success" : "error",
      title: product?.name ?? t("business.scanProductNotFound"),
      amount: product && added && !house ? fmt(Number(product.sale_price)) : undefined,
    };
    setScanLog((prev) => [entry, ...prev].slice(0, 3));
  }

  useHardwareBarcodeScan({
    enabled: !saving && !scannerOpen && !fullForm && !reviewOpen,
    onScan: handleScan,
  });

  function reset() {
    setCart(EMPTY_CART);
    setQuery("");
    setPaymentMethod("cash");
    setScanLog([]);
    setReviewOpen(false);
    setFullForm(false);
  }

  /** No confirmation to slow the counter down: a mistaken tap can be undone. */
  function handleCancel() {
    const cancelled = cart;
    reset();
    toast.undo(
      house ? "business.houseCancelled" : "business.sellCancelled",
      () => setCart(cancelled),
      undefined,
      CANCELLED_TOAST
    );
  }

  function changeMode(next: Mode) {
    sonner.dismiss(CANCELLED_TOAST);
    setMode(next);
    setScanLog([]);
  }

  async function undoHouse(items: { product_id: string; quantity: number }[]) {
    const { error } = await recordHouseUse({ items, direction: "return" });
    if (error) toast.errorFrom(error);
    else toast.success("business.houseUndone");
  }

  async function handleConfirm() {
    if (submitting.current || lines.length === 0) return;
    for (const { product, quantity } of lines) {
      if (!validateQuantity(quantity, product.unit_of_measure)) {
        toast.error("business.errorQtyInvalid");
        return;
      }
      if (quantity > Number(product.stock)) {
        toast.error("business.errorInsufficientStock", {
          name: product.name,
          stock: String(product.stock),
        });
        return;
      }
      if (!house && Number(product.sale_price) <= 0) {
        toast.error("business.sellNoPrice", { name: product.name });
        return;
      }
    }

    if (!navigator.onLine) {
      toast.offline();
      return;
    }

    submitting.current = true;
    try {
      if (house) {
        const { done, error } = await recordHouseUse({
          items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
          direction: "take",
        });
        if (done.length > 0) {
          toast.undo("business.houseSaved", () => void undoHouse(done), {
            what: countOf(done.length),
          });
        }
        if (error) {
          // Keep only what was not saved, so retrying cannot record it twice.
          setCart(done.reduce<Cart>((c, item) => setCartQuantity(c, item.product_id, 0), cart));
          toast.errorFrom(error);
          return;
        }
      } else {
        await createSaleWithItems({
          customer_id: null,
          date: new Date().toISOString(),
          notes: null,
          payment_method: paymentMethod,
          apply_card_surcharge: false,
          amount_paid: null,
          items: lines.map((l) => ({
            product_id: l.product.id,
            quantity: l.quantity,
            unit_price: Number(l.product.sale_price),
            line_total: l.total,
          })),
        });
        toast.success("business.sellSaved", { total: fmt(total) });
      }
      reset();
    } catch (err) {
      toast.errorFrom(err, "save", { reviewHref: "/dashboard/business/sales" });
    } finally {
      submitting.current = false;
    }
  }

  if (fullForm) {
    return (
      <AddSaleForm
        products={products}
        customers={contacts.filter((c) => c.type === "customer" || c.type === "both")}
        initialItems={lines.map((l) => ({ product: l.product, quantity: l.quantity }))}
        isSubmitting={isCreating}
        onCancel={() => setFullForm(false)}
        onSubmit={async (payload) => {
          await createSaleWithItems(payload);
          toast.success("toast.saleSaved");
          reset();
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-[calc(9rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 md:pb-28 md:pt-8">
      <h1 className="sr-only">{t("nav.sell")}</h1>

      <div
        role="group"
        aria-label={t("business.sellModeLabel")}
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        {(["sale", "house"] as const).map((value) => {
          const Icon = value === "sale" ? ShoppingCart : House;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => changeMode(value)}
              className={cn(
                "flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === value
                  ? value === "house"
                    ? "bg-warning/20 text-foreground shadow-sm"
                    : "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground"
              )}
            >
              <Icon className="size-4" aria-hidden />
              {t(value === "sale" ? "business.sellModeSale" : "business.sellModeHouse")}
            </button>
          );
        })}
      </div>
      {house ? (
        <p className="mt-2 text-sm text-muted-foreground">{t("business.houseHint")}</p>
      ) : null}

      <div className="sticky top-[var(--top-bar)] z-10 -mx-4 flex gap-2 bg-background px-4 pb-2 pt-3 sm:-mx-6 sm:px-6">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("business.searchProducts")}
            aria-label={t("business.searchProducts")}
            className="h-11 px-9 text-base"
          />
          {query ? (
            <button
              type="button"
              aria-label={t("business.sellClearSearch")}
              onClick={() => setQuery("")}
              className="absolute right-0 top-0 flex size-11 items-center justify-center text-muted-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0"
          aria-label={t("business.scanBarcode")}
          onClick={() => setScannerOpen((open) => !open)}
        >
          <ScanBarcode className="size-5" aria-hidden />
        </Button>
      </div>

      {scannerOpen || scanLog.length > 0 ? (
        <div className="mb-3 space-y-3">
          <BarcodeScanPanel
            active={scannerOpen}
            onScan={handleScan}
            onClose={() => setScannerOpen(false)}
          />
          <ScanLog label={t("business.lastScan")} items={scanLog} />
        </div>
      ) : null}

      {tiles.length === 0 ? (
        <EmptyState
          title={t("business.noProductsMatch")}
          action={
            <Button type="button" variant="outline" onClick={() => setQuery("")}>
              {t("business.sellClearSearch")}
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 lg:grid-cols-5">
          {tiles.map((product) => {
            const quantity = cart.get(product.id) ?? 0;
            const out = isOutOfStock(product);
            return (
              <li key={product.id} className="relative">
                <button
                  type="button"
                  onClick={(event) => handleTileTap(product, event.timeStamp)}
                  className={cn(
                    "flex h-full min-h-24 w-full touch-manipulation flex-col justify-between rounded-xl border p-3 text-left transition-transform duration-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    quantity > 0
                      ? house
                        ? "border-warning ring-1 ring-warning"
                        : "border-primary ring-1 ring-primary"
                      : "border-border",
                    out ? "bg-muted text-muted-foreground" : "bg-card"
                  )}
                >
                  <span
                    className={cn(
                      "line-clamp-2 text-sm font-medium leading-snug",
                      quantity > 0 && "pr-7"
                    )}
                  >
                    {product.name}
                  </span>
                  <span
                    className={cn(
                      "mt-2 flex items-baseline justify-between gap-2",
                      quantity > 0 && "pr-10"
                    )}
                  >
                    {house ? null : (
                      <span className="text-base font-semibold tabular-nums">
                        {fmt(Number(product.sale_price))}
                      </span>
                    )}
                    <span
                      className={cn(
                        "truncate text-xs tabular-nums text-muted-foreground",
                        quantity > 0 && "max-[359px]:hidden",
                        out && "font-medium"
                      )}
                    >
                      {out
                        ? t("business.outOfStock")
                        : t("business.sellStock", { stock: product.stock })}
                    </span>
                  </span>
                  {quantity > 0 ? (
                    <span
                      className={cn(
                        "absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums",
                        house
                          ? "bg-warning text-warning-foreground"
                          : "bg-primary text-primary-foreground"
                      )}
                    >
                      {quantity}
                    </span>
                  ) : null}
                </button>
                {quantity > 0 ? (
                  <button
                    type="button"
                    aria-label={t("business.sellRemoveOne", { name: product.name })}
                    onClick={(event) => removeOne(product, event.timeStamp)}
                    className="group absolute bottom-0 right-0 flex size-12 touch-manipulation items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full border border-border bg-muted text-foreground transition-transform group-active:scale-90">
                      <Minus className="size-4" aria-hidden />
                    </span>
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {matches.length > tiles.length ? (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          {t("business.sellMoreHint")}
        </p>
      ) : null}

      {lines.length > 0 ? (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 border-t border-border bg-background px-4 py-3 md:bottom-0 md:left-[var(--sidebar-width,0px)]">
          <div className="mx-auto flex max-w-lg items-center gap-1">
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronUp className="size-5 shrink-0 text-muted-foreground max-[374px]:hidden" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {t("business.sellSeeDetail")} ({lines.length})
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {lines.map((l) => `${l.quantity} × ${l.product.name}`).join(", ")}
                </span>
              </span>
            </button>
            <Button
              type="button"
              variant="ghost"
              className="h-11 shrink-0 px-2 text-destructive"
              onClick={handleCancel}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              className="h-12 shrink-0 px-4 text-base tabular-nums"
              onClick={() => setReviewOpen(true)}
            >
              {house ? t("business.houseReview") : `${t("business.sellCharge")} ${fmt(total)}`}
            </Button>
          </div>
        </div>
      ) : null}

      <Sheet open={reviewOpen} onOpenChange={setReviewOpen}>
        <SheetContent
          side="bottom"
          className="z-[60] mx-auto max-h-[92dvh] max-w-lg gap-0 overflow-y-auto overscroll-contain rounded-t-2xl pb-[env(safe-area-inset-bottom)]"
          overlayClassName="z-[60]"
        >
          <SheetHeader className="shrink-0 pb-2">
            <SheetTitle className="text-lg">
              {t(house ? "business.sellModeHouse" : "business.sellReviewTitle")}
            </SheetTitle>
            <SheetDescription>
              {house ? t("business.houseReviewHint") : countOf(lines.length)}
            </SheetDescription>
          </SheetHeader>

          {lines.length === 0 ? (
            <p className="px-4 pb-8 text-sm text-muted-foreground">{t("business.sellEmpty")}</p>
          ) : (
            <>
              <ul className="min-h-44 divide-y divide-border overflow-y-auto px-4">
                {lines.map(({ product, quantity, total: lineTotal }) => {
                  const decimal = isDecimalUom(product.unit_of_measure);
                  return (
                    <li key={product.id} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{product.name}</p>
                          {house ? null : (
                            <p className="text-xs tabular-nums text-muted-foreground">
                              {t("business.sellEach", { price: fmt(Number(product.sale_price)) })}
                            </p>
                          )}
                        </div>
                        {house ? null : (
                          <p className="shrink-0 text-sm font-semibold tabular-nums">
                            {fmt(lineTotal)}
                          </p>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <CartQty
                          quantity={quantity}
                          decimal={decimal}
                          label={`${product.name}: ${t("business.qty")}`}
                          onChange={(next) =>
                            setCart((prev) => setCartQuantity(prev, product.id, next))
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11"
                          aria-label={`${t("business.removeLine")}: ${product.name}`}
                          onClick={() =>
                            setCart((prev) => setCartQuantity(prev, product.id, 0))
                          }
                        >
                          <X className="size-4" aria-hidden />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <SheetFooter className="mt-0 shrink-0 border-t border-border">
                {house ? null : (
                  <SegmentedControl
                    className="flex md:w-fit"
                    label={t("business.paysWith")}
                    value={paymentMethod}
                    onChange={setPaymentMethod}
                    options={[
                      { value: "cash", label: t("business.paymentCash") },
                      { value: "transfer", label: t("business.paymentTransfer") },
                    ]}
                  />
                )}
                <Button
                  type="button"
                  className="h-12 text-base"
                  disabled={saving}
                  onClick={() => void handleConfirm()}
                >
                  {saving ? (
                    <PendingLabel
                      label={
                        house ? t("common.saving") : t("business.charging", { total: fmt(total) })
                      }
                    />
                  ) : house ? (
                    t("business.houseConfirm")
                  ) : (
                    `${t("business.sellCharge")} ${fmt(total)}`
                  )}
                </Button>
                <div className="flex justify-between gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 shrink-0 px-2 text-destructive"
                    disabled={saving}
                    onClick={handleCancel}
                  >
                    {t(house ? "common.cancel" : "business.sellCancel")}
                  </Button>
                  {house ? null : (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 min-w-0 flex-1 px-2"
                      disabled={saving}
                      onClick={() => {
                        setReviewOpen(false);
                        setFullForm(true);
                      }}
                    >
                      {t("business.sellMoreOptions")}
                    </Button>
                  )}
                </div>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Keeps what is being typed, so clearing the field does not drop the line. */
function CartQty({
  quantity,
  decimal,
  label,
  onChange,
}: {
  quantity: number;
  decimal: boolean;
  label: string;
  onChange: (quantity: number) => void;
}) {
  const [text, setText] = React.useState(String(quantity));
  return (
    <div onBlur={() => setText(String(quantity))}>
      <LineQty
        value={text}
        step={decimal ? "0.01" : "1"}
        min={decimal ? "0.01" : "1"}
        inputMode={decimal ? "decimal" : "numeric"}
        decreaseLabel={`${label} −`}
        increaseLabel={`${label} +`}
        onChange={(value) => {
          setText(value);
          if (Number(value) > 0) onChange(Number(value));
        }}
      />
    </div>
  );
}
