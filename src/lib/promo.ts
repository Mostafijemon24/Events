export function promoDiscountBps(code: string | undefined) {
  const raw = process.env.PROMO_CODES || "";
  if (!code || !raw) return 0;
  const needle = code.trim().toLowerCase();
  for (const entry of raw.split(",")) {
    const [name, pct] = entry.split(":").map((s) => s.trim());
    if (!name || name.toLowerCase() !== needle) continue;
    const n = Number(pct);
    if (!Number.isFinite(n) || n <= 0 || n > 100) return 0;
    return Math.round(n * 100);
  }
  return 0;
}

export function applyPromo(subtotalCents: number, code: string | undefined) {
  const bps = promoDiscountBps(code);
  return Math.round(subtotalCents * (bps / 10000));
}

export function platformFeeCents(amountAfterDiscount: number) {
  const bps = Number(process.env.PLATFORM_FEE_BPS || "400");
  const safe = Number.isFinite(bps) ? Math.min(2000, Math.max(0, bps)) : 400;
  return Math.round(Math.max(0, amountAfterDiscount) * (safe / 10000));
}
