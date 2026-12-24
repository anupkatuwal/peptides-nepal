import React from 'react';
import { useStore } from '../context/StoreContext';
import { CheckCircle2, Package, Truck, ShieldCheck, Printer, ArrowRight, Clock, MessageSquare } from 'lucide-react';
import { WalletPaymentCard, WALLETS, isWallet } from '../components/WalletPaymentCard';

export const OrderConfirmationPage: React.FC = () => {
  const { lastOrder, navigateTo } = useStore();

  if (!lastOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F2F7F4]">No recent order found</h1>
        <button
          onClick={() => navigateTo('shop')}
          className="px-6 py-2.5 rounded-full bg-[#34D399] text-[#04150F] text-xs font-bold"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 space-y-8">
      <ol className="flex items-center justify-center gap-5 text-[11px] font-bold uppercase tracking-wider" aria-label="Checkout progress">
        <li className="flex items-center gap-1.5 text-[#34D399]">
          <span className="w-5 h-5 rounded-full bg-[#34D399]/20 border border-[#34D399] inline-flex items-center justify-center">✓</span>
          <span>Cart</span>
        </li>
        <li className="flex items-center gap-1.5 text-[#34D399]">
          <span className="w-5 h-5 rounded-full bg-[#34D399]/20 border border-[#34D399] inline-flex items-center justify-center">✓</span>
          <span>Payment</span>
        </li>
        <li className="flex items-center gap-1.5 text-[#F2F7F4]">
          <span className="w-5 h-5 rounded-full bg-[#34D399] text-[#04150F] inline-flex items-center justify-center">✓</span>
          <span>Confirmed</span>
        </li>
      </ol>
      
      {/* Success Card Header */}
      <div className="bg-[#111815] rounded-3xl p-6 sm:p-10 border border-[#34D399]/35 text-center space-y-4 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-[#10B981]/15 text-[#34D399] mx-auto flex items-center justify-center border-2 border-[#34D399]/45">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#34D399]">
            Order Successfully Confirmed
          </span>
          <h1 className="text-3xl font-black text-[#F2F7F4] tracking-tight">
            Thank you, {lastOrder.customerName}!
          </h1>
          <p className="text-xs text-[#B4C7BE]">
            Your order number is <strong className="text-[#F2F7F4] font-mono">{lastOrder.orderNumber}</strong>. A confirmation has been registered for Nepal dispatch.
          </p>
        </div>

        {/* Live Delivery Status Timeline */}
        <div className="pt-6 border-t border-[#1C2823] max-w-lg mx-auto">
          <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
            <div className="space-y-1.5">
              <div className="w-7 h-7 mx-auto rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">
                ✓
              </div>
              <span className="font-bold text-[#F2F7F4] block">Confirmed</span>
            </div>
            <div className="space-y-1.5">
              <div className="w-7 h-7 mx-auto rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold animate-pulse">
                2
              </div>
              <span className="font-bold text-[#F2F7F4] block">Delhi Partner</span>
            </div>
            <div className="space-y-1.5">
              <div className="w-7 h-7 mx-auto rounded-full bg-[#1C2823] text-[#849D92] flex items-center justify-center font-bold">
                3
              </div>
              <span className="text-[#849D92] block">Nepal Transit</span>
            </div>
            <div className="space-y-1.5">
              <div className="w-7 h-7 mx-auto rounded-full bg-[#1C2823] text-[#849D92] flex items-center justify-center font-bold">
                4
              </div>
              <span className="text-[#849D92] block">Delivered</span>
            </div>
          </div>
          <p className="text-[11px] text-[#B4C7BE] mt-3 font-medium">
            Standard delivery timeline: 10 to 14 days directly to your destination in Nepal.
          </p>
        </div>
      </div>

      {/* Order & Shipping Details Card */}
      <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-[#1C2823] pb-4">
          <div>
            <span className="text-xs text-[#849D92] uppercase font-bold block">Tracking Code</span>
            <span className="text-base font-black font-mono text-[#F2F7F4]">{lastOrder.trackingNumber}</span>
          </div>
          <div className="text-right">
            <span className="text-xs text-[#849D92] uppercase font-bold block">Payment Status</span>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
              lastOrder.paymentStatus === 'verified'
                ? 'bg-[#10B981]/15 text-[#34D399]'
                : 'bg-[#F59E0B]/15 text-[#FBBF24]'
            }`}>
              {lastOrder.paymentStatus === 'verified' ? 'Verified (Paid)' : 'Pending (Payment Verification)'}
            </span>
          </div>
        </div>

        {/* Not paid yet with eSewa / Khalti: show the same payment details as checkout */}
        {lastOrder.paymentStatus === 'pending' && isWallet(lastOrder.paymentMethod) && (
          <WalletPaymentCard
            method={lastOrder.paymentMethod}
            amountNpr={lastOrder.totalNpr}
            orderNumber={lastOrder.orderNumber}
            customerName={lastOrder.customerName}
          />
        )}

        {/* Shipping address info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#0D1310] p-4 rounded-xl border border-[#273831]">
            <span className="font-bold text-[#F2F7F4] block uppercase text-[10px] mb-1">
              Destination Address:
            </span>
            <p className="font-medium text-[#F2F7F4]">{lastOrder.customerName}</p>
            <p className="text-[#B4C7BE]">{lastOrder.address}</p>
            <p className="text-[#B4C7BE]">{lastOrder.city}, {lastOrder.district}</p>
            <p className="text-[#B4C7BE] font-mono mt-1">Tel: {lastOrder.phone}</p>
          </div>

          <div className="bg-[#0D1310] p-4 rounded-xl border border-[#273831]">
            <span className="font-bold text-[#F2F7F4] block uppercase text-[10px] mb-1">
              Payment &amp; Logistics:
            </span>
            <p className="text-[#B4C7BE]">
              Method: <strong className="uppercase text-[#F2F7F4]">{lastOrder.paymentMethod}</strong>
            </p>
            {lastOrder.transactionRef && (
              <p className="text-[#B4C7BE] font-mono text-[11px] mt-0.5">
                Ref: {lastOrder.transactionRef}
              </p>
            )}
            <p className="text-[#B4C7BE] mt-2">
              Sourced via: <span className="font-medium text-[#F2F7F4]">Delhi Peptides Partner Company</span>
            </p>
            <p className="text-[#34D399] font-semibold text-[11px] mt-0.5">
              Estimated delivery: 10 to 14 days
            </p>
          </div>
        </div>

        {/* Unboxing Video & One-Time Code Verification Tip */}
        <div className="bg-[#0D1310] border border-[#395147] rounded-2xl p-4 space-y-2 text-xs text-[#F2F7F4]">
          <div className="flex items-center gap-2 font-bold text-[#F2F7F4]">
            <ShieldCheck className="w-4 h-4 text-[#34D399]" />
            <span>Delivery Unboxing Tip &amp; Brand Authentication</span>
          </div>
          <p className="text-[11px] text-[#B4C7BE] leading-relaxed">
            All authentic products (e.g. <em>Enhanced Pharmaceuticals</em>) feature a <strong>one-time scratch-off security code</strong> on the box to verify on the manufacturer's legitimate website. Codes can only be redeemed once.
          </p>
          <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/35 p-2.5 rounded-xl text-[10px] text-[#FDE68A] leading-relaxed">
            📹 <strong>Record an Unboxing Video:</strong> Please record an unbroken video while opening your delivery parcel and verifying the code. While our products are strictly authentic, accurately dosed, and a defect has never occurred, this video serves as your valid evidence for a money-back claim or immediate replacement.
          </div>
        </div>

        {/* Items Table */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#B4C7BE]">
            Items Ordered
          </h2>
          <div className="divide-y divide-[#1C2823] border border-[#1C2823] rounded-2xl overflow-hidden">
            {lastOrder.items.map((item, idx) => (
              <div key={idx} className="p-3.5 bg-[#090D0B] flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[#F2F7F4]">{item.productName}</p>
                  <p className="text-[#849D92]">{item.vialMg}mg · Quantity: {item.quantity}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#F2F7F4] block">
                    रू {(item.totalNpr || Math.round((item.totalInr || 0) * 1.6)).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#849D92]">
                    ₹ {item.totalInr ? item.totalInr.toLocaleString() : Math.round((item.totalNpr || 0) / 1.6).toLocaleString()} INR
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing totals */}
          <div className="bg-[#0D1310] p-4 rounded-2xl border border-[#273831] space-y-1.5 text-xs text-[#B4C7BE]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>रू {(lastOrder.subtotalNpr || Math.round((lastOrder.subtotalInr || 0) * 1.6)).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping &amp; Handling (Delhi Cold-Chain):</span>
              <span>रू {(lastOrder.deliveryFeeNpr ?? Math.round((lastOrder.deliveryFeeInr ?? 4500) * 1.6)).toLocaleString()}</span>
            </div>
            {(lastOrder.discountInr ?? 0) > 0 && (
              <div className="flex justify-between text-[#34D399] font-bold">
                <span>Discount Applied:</span>
                <span>- रू {(lastOrder.discountNpr ?? Math.round(lastOrder.discountInr * 1.6)).toLocaleString()}</span>
              </div>
            )}
            <div className="border-t border-[#273831] pt-2 flex justify-between font-bold text-sm text-[#F2F7F4]">
              <div>
                <span>Total Amount:</span>
                <span className="text-xs text-[#849D92] font-normal block">
                  ₹ {(lastOrder.totalInr || Math.round(lastOrder.totalNpr / 1.6)).toLocaleString()} INR
                </span>
              </div>
              <span className="text-lg font-black">
                रू {lastOrder.totalNpr.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-3 pt-4 border-t border-[#1C2823]">
          {/* Feature 3: Automated WhatsApp Order Dispatch Button */}
          <div className="bg-[#EBF7EE] p-4 rounded-2xl border border-[#25D366]/40 space-y-2.5 text-center">
            <span className="text-[11px] font-bold text-[#A7F3D0] block">
              ⚡ Instant 1-Click WhatsApp Verification &amp; QR Dispatch:
            </span>
            <a
              href={`https://wa.me/9779808318864?text=${encodeURIComponent(
                `Namaste Peptides Nepal! 🔬\n\nI have just placed Order #${lastOrder.orderNumber} on the website.\n\n*Customer Details:*\n• Name: ${lastOrder.customerName}\n• Phone: ${lastOrder.phone}\n• Address: ${lastOrder.address}, ${lastOrder.city}, ${lastOrder.district}\n\n*Ordered Items:*\n${lastOrder.items.map(i => `• ${i.productName} (Qty: ${i.quantity})`).join('\n')}\n\n*Total Amount:* रू ${lastOrder.totalNpr.toLocaleString()} NPR (₹ ${lastOrder.totalInr} INR)\n*Payment Method:* ${lastOrder.paymentMethod.toUpperCase()}${lastOrder.transactionRef ? ` (Ref: ${lastOrder.transactionRef})` : ''}\n*Tracking Code:* ${lastOrder.trackingNumber}\n\n${isWallet(lastOrder.paymentMethod) ? `I am paying to ${WALLETS[lastOrder.paymentMethod].label} ID ${WALLETS[lastOrder.paymentMethod].walletId} with Order #${lastOrder.orderNumber} in the remarks. I will send the payment screenshot here.` : 'Please confirm order receipt and send payment QR / transit dispatch verification.'}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-sm font-black flex items-center justify-center gap-2.5 shadow-md transition-all text-center tracking-wide"
            >
              <MessageSquare className="w-5 h-5" />
              <span>Send Order Details to WhatsApp (+977 9808318864)</span>
            </a>
            <p className="text-[10px] text-[#34D399]">
              Opens WhatsApp with your complete order breakdown pre-filled. We reply to verify your order and confirm your payment.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => window.print()}
              className="flex-1 py-3 rounded-full border border-[#273831] text-xs font-bold text-[#F2F7F4] hover:bg-[#090D0B] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Order Receipt</span>
            </button>

            <button
              onClick={() => navigateTo('account')}
              className="flex-1 py-3 rounded-full bg-[#34D399] text-[#04150F] text-xs font-bold hover:bg-[#10241E] flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>View All Orders in Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};
