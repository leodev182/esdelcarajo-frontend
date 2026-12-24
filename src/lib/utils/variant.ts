import type { Gender, OrderItem } from "@/src/lib/types";

interface VariantInfo {
  size?: string | null;
  gender?: Gender | null;
  color?: string | null;
  shirtColor?: string | null;
}

export function normalizeColor(color?: string | null): string {
  return (color ?? "").trim().toUpperCase();
}

/** Color que elige el cliente: el de la prenda u objeto, o el del estampado si no hay otro */
export function getDisplayColor(variant: VariantInfo): string {
  return normalizeColor(variant.shirtColor) || normalizeColor(variant.color);
}

/** Color del estampado, solo si aporta algo distinto al color principal */
export function getPrintColor(variant: VariantInfo): string | null {
  const print = normalizeColor(variant.color);
  return print && print !== getDisplayColor(variant) ? print : null;
}

/** Ej: "M · NEGRA · Estampado ROJO · MEN" o, sin tallas, solo "NEGRA" */
export function formatVariant(
  variant: VariantInfo,
  { hasSizes = true, showGender = false } = {}
): string {
  const print = getPrintColor(variant);

  return [
    hasSizes && variant.size,
    getDisplayColor(variant),
    print && `Estampado ${print}`,
    hasSizes && showGender && variant.gender,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Las órdenes viejas no guardaron el color de la prenda: se toma de la variante */
export function formatOrderItem(
  item: OrderItem,
  options?: { showGender?: boolean }
): string {
  return formatVariant(
    {
      size: item.variantSize,
      gender: item.variantGender,
      color: item.variantColor,
      shirtColor: item.variantShirtColor ?? item.variant?.shirtColor,
    },
    options
  );
}
