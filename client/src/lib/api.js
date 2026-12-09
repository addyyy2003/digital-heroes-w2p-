import { supabase } from './supabase';

const RAW_MATCH = (import.meta.env.VITE_API_URL || '').trim().match(/https?:\/\/[^\s\)\]]+/);
const RAW_MATCH=(import.meta.env.VITE_API_URL||"").trim().match(/https?:\/\/[^\s\)\]]+/);const RAW_API_URL=RAW_MATCH?RAW_MATCH[0]:"";
const API_URL = RAW_API_URL
  ? (RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL.replace(/\/+$/, '')}/api`)
  : (window.location.hostname === 'localhost'
      ? 'http://localhost:5001/api'
      : 'https://digital-heroes-w2p-api.onrender.com/api');

export async function apiRequest(path, options = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API returned non-JSON response (${res.status}) from ${API_URL}${path}`);
  }

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
}

export function calculateClientQuote(product, config) {
  if (!product) return null;
  const widthMm = Math.min(Math.max(Number(config.widthMm) || product.default_width_mm, product.min_width_mm), product.max_width_mm);
  const heightMm = Math.min(Math.max(Number(config.heightMm) || product.default_height_mm, product.min_height_mm), product.max_height_mm);
  const quantity = Math.max(1, parseInt(config.quantity, 10) || 1);
  const materials = Array.isArray(product.materials) ? product.materials : [];
  const selectedMaterial = materials.find((m) => m.id === config.materialId) || materials[0] || { id: 'std', name: 'Standard', multiplier: 1 };

  const areaSqCm = (widthMm / 10) * (heightMm / 10);
  const baseUnitCost = areaSqCm * Number(product.rate_per_sq_cm) * Number(selectedMaterial.multiplier || 1);
  const rawUnitPrice = baseUnitCost + Number(product.base_setup_fee) / quantity;

  const tiers = Array.isArray(product.discount_tiers) ? product.discount_tiers : [];
  const tier = [...tiers].sort((a, b) => b.minQty - a.minQty).find((t) => quantity >= t.minQty) || { minQty: 1, discount: 0 };
  const discountRate = Number(tier.discount || 0);
  const unitPrice = Number((rawUnitPrice * (1 - discountRate)).toFixed(2));
  const rawSubtotal = Number((rawUnitPrice * quantity).toFixed(2));
  const subtotal = Number((unitPrice * quantity).toFixed(2));
  const discountAmount = Number(Math.max(0, rawSubtotal - subtotal).toFixed(2));
  const vatAmount = Number((subtotal * 0.2).toFixed(2));
  const totalAmount = Number((subtotal + vatAmount).toFixed(2));

  return {
    widthMm,
    heightMm,
    orientation: config.orientation || 'landscape',
    quantity,
    materialId: selectedMaterial.id,
    materialName: selectedMaterial.name,
    areaSqCm: Number(areaSqCm.toFixed(2)),
    unitPrice,
    discountPercent: Math.round(discountRate * 100),
    discountAmount,
    subtotal,
    vatAmount,
    totalAmount
  };
}
