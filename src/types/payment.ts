// ======================================================
// PAYMENT — shared types & channel ids
// ======================================================

/**
 * One payment summary handed from a payment modal to the sale screen.
 * The modal owns the rich entry; the sale only needs the amount and the
 * chosen transaction-channel option to build the payment rows.
 */
export interface ChannelPaymentEntry {
  amount: number;
  channelOptionId: number;
  refNo?: string;
  /** Voucher / slip payments only: the redeem request id sent as referenceId. */
  requestId?: number;
  /** Card payments only: the POS machine (channel 4) option that was used. */
  posMachineId?: number;
  /** Voucher / slip payments: the redeem type name (e.g. Reward, Wd Voucher). */
  redeemTypeName?: string;
}

/** Reward and WD vouchers cannot carry an invoice discount. */
export const isDiscountBlockedVoucherType = (voucherType: string): boolean => {
  const normalized = voucherType.toLowerCase().replace(/[^a-z0-9]/g, "");

  return (
    normalized.includes("reward") ||
    normalized.startsWith("wd") ||
    normalized.includes("wdvoucher")
  );
};

/** Transaction channel ids used when saving a sale and to fill dropdowns. */
export const PAYMENT_CHANNEL_IDS = {
  cash: 1,
  mfs: 2,
  card: 3,
  /** POS machines are configured as their own channel. */
  posMachine: 4,
  voucher: 5,
  slip: 6,
} as const;
