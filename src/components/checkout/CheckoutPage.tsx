"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/lib/hooks/useAuth";
import { useCart } from "@/src/lib/hooks/useCart";
import { useCreateOrder } from "@/src/lib/hooks/useOrders";
import { useAddresses } from "@/src/lib/hooks/useAddresses";
import { AddressSelector } from "./AddressSelector";
import { AddressForm } from "@/src/components/forms/AddressForm";
import { PaymentMethodSelector, PaymentMethod } from "./PaymentMethodSelector";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Address } from "@/src/lib/types";
import { getErrorMessage } from "@/src/lib/api/client";
import { logger } from "@/src/lib/utils/logger";
import { PriceDisplay } from "../product/PriceDisplay";
import { formatVariant } from "@/src/lib/utils/variant";

export function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { cart } = useCart();
  const createOrder = useCreateOrder();
  const { data: addresses } = useAddresses();
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod | null>(null);
  const [customerNotes, setCustomerNotes] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  useEffect(() => {
    if (isCreatingOrder || authLoading) return;

    if (!isAuthenticated) {
      router.push("/login?callbackUrl=/checkout");
      return;
    }

    if (!cart || cart.items.length === 0) {
      router.push("/");
    }
  }, [isAuthenticated, authLoading, cart, router, isCreatingOrder]);

  useEffect(() => {
    if (!addresses || selectedAddressId) return;
    const def = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (def) setSelectedAddressId(def.id);
  }, [addresses, selectedAddressId]);

  if (!cart || cart.items.length === 0) {
    return null;
  }

  const handleAddressFormSuccess = () => {
    setShowAddressForm(false);
    setEditingAddress(null);
  };

  const handleAddNew = () => {
    setEditingAddress(null);
    setShowAddressForm(true);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setShowAddressForm(true);
  };

  const handleCancel = () => {
    setShowAddressForm(false);
    setEditingAddress(null);
  };

  const handleCreateOrder = async () => {
    if (!selectedAddressId || !selectedPaymentMethod) return;

    setIsCreatingOrder(true);

    try {
      const order = await createOrder.mutateAsync({
        addressId: selectedAddressId,
        paymentMethod: selectedPaymentMethod,
        customerNotes: customerNotes || undefined,
      });

      toast.success("Pedido creado exitosamente");
      router.push(`/order/${order.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error) || "Error al crear el pedido");
      logger.error("Error al crear el pedido", error);
      setIsCreatingOrder(false);
    }
  };

  const canProceed = selectedAddressId && selectedPaymentMethod;

  return (
    <div className="container px-6 py-12">
      <h1 className="text-4xl font-bold mb-8">Checkout</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="border-2 border-dark rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-6">Dirección de Envío</h2>

            {showAddressForm ? (
              <AddressForm
                address={editingAddress}
                onSuccess={handleAddressFormSuccess}
                onCancel={handleCancel}
              />
            ) : (
              <AddressSelector
                selectedAddressId={selectedAddressId}
                onSelectAddress={setSelectedAddressId}
                onAddNew={handleAddNew}
                onEdit={handleEdit}
              />
            )}
          </div>

          <div className="border-2 border-dark rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-6">Método de Pago</h2>
            <PaymentMethodSelector
              selectedMethod={selectedPaymentMethod}
              onSelectMethod={setSelectedPaymentMethod}
            />

            <div className="mt-6">
              <label className="block text-sm font-bold mb-2">
                Notas adicionales (opcional)
              </label>
              <Textarea
                placeholder="Instrucciones especiales, horario de entrega preferido, etc."
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="border-2 border-dark rounded-lg p-6 sticky top-24">
            <h3 className="text-xl font-bold mb-4">Resumen del Pedido</h3>

            <div className="space-y-4 mb-6">
              {cart.items.map((item) => (
                <div key={item.id} className="flex gap-3 text-sm">
                  <div className="flex-1">
                    <p className="font-bold">{item.variant.product.name}</p>
                    <p className="text-muted-foreground">
                      {formatVariant(item.variant, {
                        hasSizes: item.variant.product.category?.hasSizes,
                      })}{" "}
                      · x{item.quantity}
                    </p>
                  </div>
                  <PriceDisplay
                    priceUSD={Number(item.variant.price) * item.quantity}
                    className="font-bold"
                  />
                </div>
              ))}
            </div>

            <div className="border-t-2 border-dark pt-4 space-y-2">
              <div className="flex justify-between font-bold text-lg">
                <span>Subtotal:</span>
                <PriceDisplay priceUSD={cart.subtotal} />
              </div>
              <p className="text-sm text-muted-foreground">
                El costo de envío se acuerda por WhatsApp
              </p>
            </div>

            <Button
              size="lg"
              className="w-full mt-6"
              disabled={!canProceed || createOrder.isPending}
              onClick={handleCreateOrder}
            >
              {createOrder.isPending ? "Creando pedido..." : "Crear Pedido"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
