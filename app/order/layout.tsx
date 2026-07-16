import { CartProvider } from "@/components/order/CartProvider";
import { OrderHeader } from "@/components/order/OrderHeader";

export default function OrderLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <OrderHeader />
      <div className="pt-20">{children}</div>
    </CartProvider>
  );
}
