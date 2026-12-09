export function calculateProductPrice(product, config = {}) {
  const widthMm = Math.min(
    Math.max(Number(config.widthMm) || product.default_width_mm, product.min_width_mm),
    product.max_width_mm
  );
  const heightMm = Math.min(
    Math.max(Number(config.heightMm) || product.default_height_mm, product.min_height_mm),
    product.max_height_mm
  );
  const quantity = Math.max(1, parseInt(config.quantity, 10) || 1);
  const orientation = config.orientation === 'portrait' ? 'portrait' : 'landscape';

  const materials = Array.isArray(product.materials) ? product.materials : [];
  const selectedMaterial =
    materials.find((m) => m.id === config.materialId) ||
    materials[0] || { id: 'standard', name: 'Standard Stock', multiplier: 1.0 };

  const areaSqCm = (widthMm / 10) * (heightMm / 10);
  const baseUnitCost = areaSqCm * Number(product.rate_per_sq_cm) * Number(selectedMaterial.multiplier || 1);
  const amortizedSetupPerUnit = Number(product.base_setup_fee) / quantity;
  const rawUnitPrice = baseUnitCost + amortizedSetupPerUnit;

  const tiers = Array.isArray(product.discount_tiers) ? product.discount_tiers : [];
  const applicableTier = [...tiers]
    .sort((a, b) => b.minQty - a.minQty)
    .find((t) => quantity >= t.minQty) || { minQty: 1, discount: 0 };

  const discountRate = Number(applicableTier.discount || 0);
  const discountedUnitPrice = Number((rawUnitPrice * (1 - discountRate)).toFixed(2));
  const rawSubtotal = Number((rawUnitPrice * quantity).toFixed(2));
  const subtotal = Number((discountedUnitPrice * quantity).toFixed(2));
  const discountAmount = Number(Math.max(0, rawSubtotal - subtotal).toFixed(2));

  const vatRate = Number(process.env.VAT_RATE || 0.20);
  const vatAmount = Number((subtotal * vatRate).toFixed(2));
  const totalAmount = Number((subtotal + vatAmount).toFixed(2));

  return {
    widthMm,
    heightMm,
    orientation,
    quantity,
    materialId: selectedMaterial.id,
    materialName: selectedMaterial.name,
    areaSqCm: Number(areaSqCm.toFixed(2)),
    unitPrice: discountedUnitPrice,
    discountRate,
    discountPercent: Math.round(discountRate * 100),
    discountAmount,
    subtotal,
    vatRate,
    vatAmount,
    totalAmount,
    bleedMm: Number(product.bleed_mm || 3),
    safeMarginMm: Number(product.safe_margin_mm || 5)
  };
}
