"use client";

import { useState } from "react";
import Image from "next/image";
import { Heart, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProductBySlug } from "@/src/lib/hooks/useProducts";
import { useAuth } from "@/src/lib/hooks/useAuth";
import { useCart } from "@/src/lib/hooks/useCart";
import { PriceDisplay } from "./PriceDisplay";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { getDisplayColor, getPrintColor } from "@/src/lib/utils/variant";
import type { Gender } from "@/src/lib/types";

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { data: product, isLoading, error } = useProductBySlug(slug);
  const { isAuthenticated } = useAuth();
  const { addToCart, isAddingToCart, cart } = useCart();
  const router = useRouter();
  const pathname = usePathname();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null
  );

  const selectedVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ||
    product?.variants.find((v) => v.stock > 0) ||
    product?.variants[0] ||
    null;

  const cartItem = cart?.items.find(
    (item) => item.variantId === selectedVariant?.id
  );
  const quantityInCart = cartItem?.quantity ?? 0;
  const remainingStock = selectedVariant
    ? selectedVariant.stock - quantityInCart
    : 0;

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!selectedVariant) return;
    addToCart({
      variantId: selectedVariant.id,
      quantity: 1,
    });
  };

  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="text-center">
          <p className="text-muted-foreground">Cargando producto...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container py-12">
        <div className="text-center">
          <p className="text-destructive text-white">Producto no encontrado</p>
          <Button className="mt-4" asChild>
            <Link href="/catalogo">Volver al catálogo</Link>
          </Button>
        </div>
      </div>
    );
  }

  // ✅ FIX 1: Obtener imágenes asociadas a la variante seleccionada
  const variantImages =
    selectedVariant?.images
      ?.map((iv) => iv.image)
      .filter((img) => img.isActive) || [];

  const productGeneralImages = product.images.filter((img) => img.isActive);

  const images =
    variantImages.length > 0
      ? variantImages
      : productGeneralImages.length > 0
      ? productGeneralImages
      : [{ url: "/placeholder.png", alt: product.name }];

  const currentImage = images[selectedImageIndex];

  const sizeOrder = { S: 1, M: 2, L: 3, XL: 4, XXL: 5, XXXL: 6 };
  const hasSizes = product.category?.hasSizes !== false;
  const availableColors = [...new Set(product.variants.map(getDisplayColor))];
  const sizesForColor = [...new Set(
    product.variants
      .filter((v) => getDisplayColor(v) === getDisplayColor(selectedVariant!))
      .map((v) => v.size)
      .filter((size): size is string => !!size)
  )].sort(
    (a, b) =>
      sizeOrder[a as keyof typeof sizeOrder] -
      sizeOrder[b as keyof typeof sizeOrder]
  );
  const availableGenders = [
    ...new Set(
      product.variants
        .map((v) => v.gender)
        .filter((gender): gender is Gender => !!gender)
    ),
  ];
  const printColor = selectedVariant && getPrintColor(selectedVariant);
  // Mismo color y talla con distinto estampado: hay que dejar elegir
  const printVariants = product.variants.filter(
    (v) =>
      selectedVariant &&
      getDisplayColor(v) === getDisplayColor(selectedVariant) &&
      v.size === selectedVariant.size &&
      v.gender === selectedVariant.gender
  );

  const price = selectedVariant ? Number(selectedVariant.price) : 0;
  const hasStock = selectedVariant ? selectedVariant.stock > 0 : false;

  // ✅ FIX 2: Parsear características JSON
  const parseFeatures = (featuresJson?: string) => {
    if (!featuresJson) return null;
    try {
      return JSON.parse(featuresJson) as Record<string, string>;
    } catch {
      return null;
    }
  };

  const features = parseFeatures(selectedVariant?.features);

  const handleSizeChange = (size: string) => {
    const matches = product.variants.filter(
      (v) => v.size === size && getDisplayColor(v) === getDisplayColor(selectedVariant!)
    );
    const variant = matches.find((v) => v.stock > 0) || matches[0];
    if (variant) {
      setSelectedVariantId(variant.id);
      setSelectedImageIndex(0);
    }
  };

  const handleColorChange = (color: string) => {
    const variant = product.variants.find(
      (v) => getDisplayColor(v) === color && v.stock > 0
    );
    if (variant) {
      setSelectedVariantId(variant.id);
      setSelectedImageIndex(0);
    }
  };

  const handleGenderChange = (gender: string) => {
    const variant = product.variants.find(
      (v) =>
        v.gender === gender &&
        v.size === selectedVariant?.size &&
        getDisplayColor(v) === getDisplayColor(selectedVariant!) &&
        v.stock > 0
    );

    if (variant) {
      setSelectedVariantId(variant.id);
      setSelectedImageIndex(0); // Reset image index cuando cambia variante
    }
  };

  return (
    <div className="container py-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* GALERÍA DE IMÁGENES */}
        <div className="space-y-4">
          <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
            <Image
              src={currentImage.url}
              alt={currentImage.alt || product.name}
              fill
              className="object-cover"
              priority
            />

            {images.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background"
                  onClick={() =>
                    setSelectedImageIndex((prev) =>
                      prev === 0 ? images.length - 1 : prev - 1
                    )
                  }
                >
                  <ChevronLeft className="h-6 w-6" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background"
                  onClick={() =>
                    setSelectedImageIndex((prev) =>
                      prev === images.length - 1 ? 0 : prev + 1
                    )
                  }
                >
                  <ChevronRight className="h-6 w-6" />
                </Button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`relative aspect-square overflow-hidden rounded border-2 transition-colors ${
                    index === selectedImageIndex
                      ? "border-primary"
                      : "border-transparent hover:border-muted-foreground"
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={image.alt || `${product.name} - ${index + 1}`}
                    fill
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* INFORMACIÓN DEL PRODUCTO */}
        <div className="space-y-6">
          <div>
            <p className="text-sm text-muted-foreground mb-2">
              {product.category?.name}
            </p>
            <h1 className="text-3xl font-bold">{product.name}</h1>
          </div>

          <PriceDisplay priceUSD={price} className="text-3xl font-bold" />

          {/* ✅ DESCRIPCIÓN CORTA DE VARIANTE O DESCRIPCIÓN GENERAL */}
          <div className="text-muted-foreground">
            {selectedVariant?.shortDescription || product.description}
          </div>

          {/* ✅ CARACTERÍSTICAS DE LA VARIANTE */}
          {features && (
            <div className="border-t pt-4">
              <h3 className="font-semibold mb-3">Características:</h3>
              <ul className="space-y-2">
                {Object.entries(features).map(([key, value]) => (
                  <li key={key} className="flex items-start gap-2 text-sm">
                    <span className="text-primary">•</span>
                    <span>
                      <strong className="capitalize">{key}:</strong> {value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SELECTORES DE VARIANTE */}
          <div className="space-y-4 border-t pt-4">
            {hasSizes && sizesForColor.length > 0 && (
              <div>
                <label className="text-sm font-semibold mb-2 block">
                  Talla: {selectedVariant?.size}
                </label>
                <div className="flex flex-wrap gap-2">
                  {sizesForColor.map((size) => {
                    const hasStock = product.variants.some(
                      (v) =>
                        v.size === size &&
                        getDisplayColor(v) === getDisplayColor(selectedVariant!) &&
                        v.stock > 0
                    );
                    const isSelected = selectedVariant?.size === size;

                    return (
                      <Button
                        key={size}
                        variant={isSelected ? "default" : "outline"}
                        disabled={!hasStock}
                        onClick={() => handleSizeChange(size)}
                      >
                        {size}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedVariant && availableColors.length === 1 && (
              <p className="text-sm font-semibold">
                Color: {getDisplayColor(selectedVariant)}
              </p>
            )}

            {availableColors.length > 1 && (
              <div>
                <label className="text-sm font-semibold mb-2 block">
                  Color: {getDisplayColor(selectedVariant!)}
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((color) => {
                    const isSelected = getDisplayColor(selectedVariant!) === color;

                    return (
                      <Button
                        key={color}
                        variant={isSelected ? "default" : "outline"}
                        onClick={() => handleColorChange(color)}
                      >
                        {color}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            {hasSizes && printVariants.length > 1 ? (
              <div>
                <label className="text-sm font-semibold mb-2 block">
                  Estampado: {printColor ?? "Único"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {printVariants.map((v) => (
                    <Button
                      key={v.id}
                      variant={v.id === selectedVariant?.id ? "default" : "outline"}
                      disabled={v.stock === 0}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setSelectedImageIndex(0);
                      }}
                    >
                      {getPrintColor(v) ?? "Único"}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              hasSizes &&
              printColor && (
                <p className="text-sm font-semibold">Estampado: {printColor}</p>
              )
            )}

            {hasSizes && availableGenders.length > 1 && (
              <div>
                <label className="text-sm font-semibold mb-2 block">
                  Género: {selectedVariant?.gender}
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableGenders.map((gender) => {
                    const hasVariantWithGender = product.variants.some(
                      (v) =>
                        v.gender === gender &&
                        v.size === selectedVariant?.size &&
                        getDisplayColor(v) === getDisplayColor(selectedVariant!) &&
                        v.stock > 0
                    );
                    const isSelected = selectedVariant?.gender === gender;

                    return (
                      <Button
                        key={gender}
                        variant={isSelected ? "default" : "outline"}
                        disabled={!hasVariantWithGender}
                        onClick={() => handleGenderChange(gender)}
                      >
                        {gender}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* STOCK */}
          {selectedVariant && (
            <div className="text-sm">
              {hasStock ? (
                <p className="text-green-600">
                  En stock ({selectedVariant.stock} disponibles)
                </p>
              ) : (
                <p className="text-destructive">Agotado</p>
              )}
            </div>
          )}

          {/* BOTONES DE ACCIÓN */}
          <div className="flex gap-4">
            <Button
              size="lg"
              className="flex-1"
              disabled={isAuthenticated && (!selectedVariant || isAddingToCart || remainingStock <= 0)}
              onClick={handleAddToCart}
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {!isAuthenticated
                ? "Inicia sesión para comprar"
                : isAddingToCart
                ? "Agregando..."
                : remainingStock <= 0 && selectedVariant
                ? quantityInCart > 0
                  ? "Máximo en carrito"
                  : "Sin stock"
                : "Agregar al Carrito"}
            </Button>

            {isAuthenticated && (
              <Button size="lg" variant="outline">
                <Heart className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ✅ DESCRIPCIÓN LARGA SEO AL FINAL */}
      {product.longDescription && (
        <div className="mt-16 border-t">
          <div className="container pt-8">
            <h2 className="text-2xl font-bold mb-4">Acerca de este producto</h2>
            <div className="prose prose-gray max-w-none">
              <p className="text-muted-foreground whitespace-pre-line">
                {product.longDescription}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
