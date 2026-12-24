import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { CatalogPricingNote } from './CatalogPricingNote';
import {
  Truck,
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  Tag,
  ShieldCheck,
  MapPin,
  MessageSquare,
  Mail,
  UserCheck,
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    cartDeliveryFee,
    cartDiscount,
    cartTotal,
    couponCode,
    applyCoupon,
    removeCoupon,
    navigateTo,
    deliveryZone,
    setDeliveryZone,
    currentUser,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const subtotalNpr = Math.round(cartSubtotal * 1.6);
  const deliveryFeeNpr = Math.round(cartDeliveryFee * 1.6);
  const discountNpr = Math.round(cartDiscount * 1.6);
  const totalNpr = Math.round(cartTotal * 1.6);
  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = applyCoupon(promoInput);
    setPromoFeedback(res);
    if (res.success) setPromoInput('');
  };

  const handleCheckoutClick = (mode: 'signup' | 'guest' = 'signup') => {
    try {
      sessionStorage.setItem('pn_checkout_mode', mode);
    } catch {
      // ignore storage errors
    }
    setIsCartOpen(false);
    navigateTo('checkout');
  };

  const whatsappInquiryText = cart.length
    ? `Namaste Peptides Nepal! Cart inquiry (${deliveryZone === 'kathmandu-valley' ? 'Kathmandu Valley' : 'Outside Valley'}): ${cart.map(i => `${i.product.name} (${i.selectedVialMg}mg × ${i.quantity})`).join(', ')}. Est. Total: रू ${totalNpr.toLocaleString()} NPR.`
    : 'Namaste Peptides Nepal! I have a sales inquiry.';

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md bg-[#0D1310] text-[#F2F7F4] shadow-2xl flex flex-col justify-between border-l border-[#273831]">
          {/* Header + Step Progress */}
          <div className="border-b border-[#273831] bg-[#111815]">
            <div className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#34D399]" />
                <h2 id="cart-drawer-title" className="text-base font-black text-[#F2F7F4]">
                  Cart &amp; Inquiry
                </h2>
                <span className="tabular-nums bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/35 text-xs font-black px-2 py-0.5 rounded-md">
                  {totalItems}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#16201C] border border-[#273831] text-[#B4C7BE] hover:text-[#F2F7F4] flex items-center justify-center transition-colors"
                aria-label="Close cart drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step-by-step confirmation progress */}
            <ol className="px-5 pb-3 grid grid-cols-3 gap-2 text-[10px] font-bold uppercase tracking-wider" aria-label="Checkout progress">
              <li className="flex items-center gap-1.5 text-[#34D399]">
                <span className="w-4 h-4 rounded-full bg-[#34D399] text-[#04150F] inline-flex items-center justify-center tabular-nums">1</span>
                <span>Cart &amp; Zone</span>
              </li>
              <li className="flex items-center gap-1.5 text-[#849D92]">
                <span className="w-4 h-4 rounded-full bg-[#1C2823] text-[#849D92] inline-flex items-center justify-center tabular-nums">2</span>
                <span>Pay &amp; Details</span>
              </li>
              <li className="flex items-center gap-1.5 text-[#849D92]">
                <span className="w-4 h-4 rounded-full bg-[#1C2823] text-[#849D92] inline-flex items-center justify-center tabular-nums">3</span>
                <span>Confirmed</span>
              </li>
            </ol>
          </div>

          {/* Delivery Zone Selector */}
          <div className="px-5 py-3.5 bg-[#090D0B] border-b border-[#273831] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#F2F7F4] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#34D399]" />
                Nepal Delivery Zone
              </span>
              <span className="tabular-nums text-[11px] font-semibold text-[#849D92]">10–14 days cold-chain</span>
            </div>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Select delivery zone">
              <button
                type="button"
                onClick={() => setDeliveryZone('kathmandu-valley')}
                aria-pressed={deliveryZone === 'kathmandu-valley'}
                className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                  deliveryZone === 'kathmandu-valley'
                    ? 'bg-[#34D399]/15 border-[#34D399] text-[#F2F7F4]'
                    : 'bg-[#111815] border-[#273831] text-[#849D92] hover:text-[#F2F7F4]'
                }`}
              >
                <span className="block text-xs font-bold">Kathmandu Valley</span>
                <span className="block text-[10px] opacity-80">KTM, Lalitpur, Bhaktapur, Thimi</span>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryZone('outside-valley')}
                aria-pressed={deliveryZone === 'outside-valley'}
                className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                  deliveryZone === 'outside-valley'
                    ? 'bg-[#34D399]/15 border-[#34D399] text-[#F2F7F4]'
                    : 'bg-[#111815] border-[#273831] text-[#849D92] hover:text-[#F2F7F4]'
                }`}
              >
                <span className="block text-xs font-bold">Outside Valley</span>
                <span className="block text-[10px] opacity-80">Pokhara &amp; Major Nepal Cities</span>
              </button>
            </div>
            <p className="text-[11px] text-[#849D92] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span>
                Flat <strong className="text-[#F2F7F4] tabular-nums">रू 7,200</strong> insured cold-chain · 100% upfront (No COD)
              </span>
            </p>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#111815] border border-[#273831] text-[#849D92] mx-auto flex items-center justify-center">
                  <ShoppingBag className="w-7 h-7 opacity-70" />
                </div>
                <h3 className="text-base font-black text-[#F2F7F4]">Your cart is empty</h3>
                <p className="text-xs text-[#849D92] max-w-xs mx-auto">
                  Browse HPLC-verified peptides, HGH kits, and sterile supplies with transparent NPR pricing.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigateTo('shop');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] text-xs font-black transition-colors"
                >
                  Explore Catalog →
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#111815] rounded-2xl p-3.5 border border-[#273831] flex gap-3.5 items-start"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    width={72}
                    height={72}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 object-cover rounded-xl flex-none border border-[#273831] bg-[#090D0B]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#F2F7F4] truncate leading-tight">
                        {item.product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-[#849D92] hover:text-[#FCA5A5] p-1 rounded-lg transition-colors"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#849D92] mt-0.5 tabular-nums">
                      {item.product.brand && <span className="font-semibold text-[#B4C7BE]">{item.product.brand} · </span>}
                      {item.selectedVialMg}mg {item.product.category === 'supplies' ? 'Volume' : 'Option'}
                    </p>

                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <span className="tabular-nums text-sm font-black text-[#F2F7F4] block">
                          रू {Math.round(item.unitPriceInr * item.quantity * 1.6).toLocaleString()}
                        </span>
                        <span className="tabular-nums text-[10px] text-[#849D92]">
                          ₹ {(item.unitPriceInr * item.quantity).toLocaleString()} INR
                        </span>
                      </div>

                      {/* Thumb-friendly Quantity Stepper */}
                      <div className="flex items-center border border-[#273831] rounded-xl bg-[#090D0B]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-[#16201C] rounded-l-xl text-[#F2F7F4] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-black text-[#F2F7F4] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-[#16201C] rounded-r-xl text-[#F2F7F4] transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Live NPR Summary */}
          {cart.length > 0 && (
            <div className="border-t border-[#273831] bg-[#111815] p-5 space-y-4">
              {/* Promo Code Form */}
              <form onSubmit={handleApplyPromo} className="space-y-1.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#849D92] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Promo code (e.g. NEPAL10)"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-[#090D0B] border border-[#273831] rounded-xl text-[#F2F7F4] placeholder:text-[#849D92] focus:outline-none focus:border-[#34D399] uppercase font-bold"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 bg-[#16201C] border border-[#395147] hover:border-[#34D399] text-[#F2F7F4] text-xs font-bold rounded-xl transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoFeedback && (
                  <p className={`text-xs ${promoFeedback.success ? 'text-[#34D399] font-semibold' : 'text-[#FCA5A5]'}`} role="status">
                    {promoFeedback.message}
                  </p>
                )}
                {couponCode && (
                  <div className="flex items-center justify-between text-xs bg-[#34D399]/12 border border-[#34D399]/35 px-3 py-1.5 rounded-xl text-[#34D399]">
                    <span className="font-bold">Applied: {couponCode}</span>
                    <button type="button" onClick={removeCoupon} className="underline text-[#FCA5A5] text-[11px] font-bold">
                      Remove
                    </button>
                  </div>
                )}
              </form>

              {/* Live NPR Price Breakdown */}
              <div className="space-y-1.5 text-xs text-[#B4C7BE]">
                <div className="flex justify-between">
                  <span>Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>
                  <span className="tabular-nums text-[#F2F7F4] font-bold">रू {subtotalNpr.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="block">Cold-Chain Shipping</span>
                    <span className="text-[10px] text-[#849D92]">
                      {deliveryZone === 'kathmandu-valley' ? 'Kathmandu Valley Hub' : 'Pokhara & Outside Valley'}
                    </span>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="text-[#F2F7F4] font-bold block">रू {deliveryFeeNpr.toLocaleString()}</span>
                    <span className="text-[10px] text-[#849D92] block">₹ {cartDeliveryFee.toLocaleString()} INR</span>
                  </div>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-[#34D399] font-bold">
                    <span>Discount</span>
                    <span className="tabular-nums">- रू {discountNpr.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline text-base font-black text-[#F2F7F4] pt-2.5 border-t border-[#273831]">
                  <div>
                    <span>Total (NPR)</span>
                    <span className="tabular-nums text-[10px] text-[#849D92] font-normal block">
                      ₹ {cartTotal.toLocaleString()} INR
                    </span>
                  </div>
                  <span className="tabular-nums text-xl text-[#34D399]">रू {totalNpr.toLocaleString()}</span>
                </div>
              </div>

              <CatalogPricingNote compact />

              {/* Primary Checkout CTA + Guest Option + Secondary WhatsApp Inquiry */}
              <div className="space-y-2">
                {currentUser ? (
                  <>
                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#34D399] font-semibold">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Signed in as {currentUser.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCheckoutClick('signup')}
                      className="w-full min-h-[46px] py-3 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-black text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <span className="tabular-nums">Proceed to Checkout (रू {totalNpr.toLocaleString()})</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCheckoutClick('signup')}
                      className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-black text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span className="tabular-nums">Sign Up with Email &amp; Checkout (रू {totalNpr.toLocaleString()})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheckoutClick('guest')}
                      className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#16201C] border border-[#395147] hover:border-[#34D399] text-[#F2F7F4] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Checkout as Guest</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <a
                  href={`https://wa.me/9779808318864?text=${encodeURIComponent(whatsappInquiryText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[40px] py-2 rounded-xl bg-[#16201C] border border-[#273831] hover:border-[#34D399] text-[#B4C7BE] hover:text-[#F2F7F4] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#34D399]" />
                  <span>Send Cart Inquiry on WhatsApp</span>
                </a>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#849D92]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
                <span>eSewa · Khalti · Fonepay · Bank · 100% Upfront</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
