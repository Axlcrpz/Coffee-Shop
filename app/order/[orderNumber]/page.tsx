import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getOrderByNumber } from "@/lib/orders";
import { getOrderPayment } from "@/lib/payments";
import { brand } from "@/lib/brand";
import { Container } from "@/components/ui/Container";
import { OrderStatusTracker } from "@/components/order/OrderStatusTracker";
import { ProofUploader } from "@/components/order/ProofUploader";
import { DeliveryFeeResponse } from "@/components/order/DeliveryFeeResponse";
import { QrPreview } from "@/components/order/QrPreview";

export const dynamic = "force-dynamic";

const typeLabel: Record<string, string> = {
  PICKUP: "Pickup",
  DINE_IN: "Dine-in",
  DELIVERY: "Delivery",
};

export default async function OrderConfirmationPage({
  params,
}: {
  params: { orderNumber: string };
}) {
  const order = await getOrderByNumber(params.orderNumber);
  if (!order) notFound();

  const payment = await getOrderPayment(order.orderNumber);
  const firstName = order.customerName.split(" ")[0];

  return (
    <Container className="max-w-2xl py-16 sm:py-20">
      <div className="text-center">
        <CheckCircle2 className="mx-auto text-coffee" size={48} strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tightest text-espresso">
          Thank you, {firstName}!
        </h1>
        <p className="mt-3 text-espresso/70">
          Your order is in. We&apos;ll keep this page updated as we make it.
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-coffee/10 bg-cream p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-coffee/10 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-espresso/40">Order number</p>
            <p className="font-serif text-xl text-espresso">{order.orderNumber}</p>
          </div>
          <span className="rounded-full border border-coffee/20 px-3 py-1 text-xs text-espresso/70">
            {typeLabel[order.type] ?? order.type}
            {order.tableNumber ? ` · Table ${order.tableNumber}` : ""}
          </span>
        </div>

        <div className="border-b border-coffee/10 py-7">
          <OrderStatusTracker orderNumber={order.orderNumber} initialStatus={order.status} />
        </div>

        <ul className="space-y-4 py-5">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-4 text-sm">
              <span className="text-espresso/80">
                {item.quantity}× {item.productName}
                {item.note && (
                  <span className="block text-xs italic text-espresso/40">“{item.note}”</span>
                )}
              </span>
              <span className="shrink-0 font-serif text-espresso">
                {brand.currency}
                {item.lineTotal}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between border-t border-coffee/10 pt-5">
          <span className="font-medium text-espresso">Total</span>
          <span className="font-serif text-2xl text-espresso">
            {brand.currency}
            {order.total}
          </span>
        </div>

        {order.notes && (
          <p className="mt-5 rounded-xl bg-ivory px-4 py-3 text-sm text-espresso/70">
            <span className="font-medium text-espresso">Notes:</span> {order.notes}
          </p>
        )}
      </div>

      {order.type === "DELIVERY" && (
        <div className="mt-6 rounded-3xl border border-coffee/10 bg-ivory p-8">
          <h2 className="font-serif text-xl font-semibold text-espresso">Delivery</h2>
          {order.deliveryAddress && (
            <p className="mt-2 text-sm text-espresso/70">
              {order.deliveryAddress}
              {order.deliveryLandmark ? ` · ${order.deliveryLandmark}` : ""}
            </p>
          )}
          {(() => {
            const fee = order.deliveryFee ?? 0;
            const grand = order.total + fee;
            switch (order.deliveryStatus) {
              case "AWAITING_RIDER":
                return (
                  <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm text-espresso/70">
                    A rider will confirm your delivery fee shortly — you&apos;ll approve it here
                    before we prepare your order.
                  </p>
                );
              case "FEE_PROPOSED":
                return (
                  <div className="mt-4 rounded-xl bg-gold/10 px-4 py-3 text-sm text-espresso/80">
                    <p>
                      Delivery fee: <strong>{brand.currency}{fee}</strong> · Total with delivery:{" "}
                      <strong>{brand.currency}{grand}</strong>
                    </p>
                    <p className="mt-1 text-espresso/60">
                      Approve to have us prepare and send your order.
                    </p>
                    <DeliveryFeeResponse orderNumber={order.orderNumber} />
                  </div>
                );
              case "FEE_APPROVED":
                return (
                  <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm text-espresso/70">
                    Fee approved ({brand.currency}{fee}) · Total {brand.currency}{grand}. We&apos;re
                    preparing your order.
                  </p>
                );
              case "PREPARING":
                return (
                  <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm text-espresso/70">
                    Preparing your order for delivery · Total {brand.currency}{grand}.
                  </p>
                );
              case "OUT_FOR_DELIVERY":
                return (
                  <p className="mt-4 rounded-xl bg-gold/10 px-4 py-3 text-sm text-espresso/80">
                    Your order is on the way!{order.riderName ? ` Rider: ${order.riderName}.` : ""}
                  </p>
                );
              case "DELIVERED":
                return (
                  <p className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                    Delivered — enjoy!
                  </p>
                );
              case "CANCELLED":
                return (
                  <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    This delivery was cancelled.
                  </p>
                );
              default:
                return null;
            }
          })()}
        </div>
      )}

      {payment && (
        <div className="mt-6 rounded-3xl border border-coffee/10 bg-ivory p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-xl font-semibold text-espresso">Payment</h2>
            <span className="text-sm text-espresso/60">
              {payment.methodName} · {brand.currency}
              {payment.amount}
            </span>
          </div>

          {payment.status === "VERIFIED" ? (
            <p className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
              ✓ Payment verified — thank you!
            </p>
          ) : payment.channel === "STORE" ? (
            <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm text-espresso/70">
              Please pay {brand.currency}
              {payment.amount} in cash when you{" "}
              {order.type === "DELIVERY" ? "receive" : "pick up"} your order.
            </p>
          ) : payment.status === "SUBMITTED" ? (
            <p className="mt-4 rounded-xl bg-gold/10 px-4 py-3 text-sm text-espresso/70">
              We&apos;ve received your payment proof and are verifying it. This page will update
              once it&apos;s confirmed.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {payment.status === "REJECTED" && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  Your previous proof couldn&apos;t be verified. Please re-upload a clear screenshot.
                </p>
              )}
              {payment.method?.instructions && (
                <p className="text-sm text-espresso/70">{payment.method.instructions}</p>
              )}
              {(payment.method?.accountName || payment.method?.accountNumber) && (
                <div className="rounded-xl bg-cream px-4 py-3 text-sm">
                  {payment.method?.accountName && (
                    <p className="text-espresso">
                      <span className="text-espresso/50">Account name:</span>{" "}
                      {payment.method.accountName}
                    </p>
                  )}
                  {payment.method?.accountNumber && (
                    <p className="text-espresso">
                      <span className="text-espresso/50">Account number:</span>{" "}
                      {payment.method.accountNumber}
                    </p>
                  )}
                </div>
              )}
              {payment.method?.qrImageUrl && (
                <QrPreview
                  qrUrl={payment.method.qrImageUrl}
                  methodName={payment.methodName}
                  instructions={payment.method.instructions}
                  accountName={payment.method.accountName}
                  accountNumber={payment.method.accountNumber}
                />
              )}
              <ProofUploader orderNumber={order.orderNumber} />
            </div>
          )}
        </div>
      )}

      <div className="mt-8 text-center">
        <Link href="/order" className="text-sm text-coffee underline-offset-4 hover:underline">
          Order something else
        </Link>
      </div>
    </Container>
  );
}
