import React, { useEffect, useState } from 'react';
import { DELIVERY_WINDOW, PAYMENT_SHORT, SHIPPING_NPR } from '../lib/storePolicy';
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
    isApprovedMember,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!isCartOpen || !isApprovedMember) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, isApprovedMember, setIsCartOpen]);

  if (!isApprovedMember || !isCartOpen) return null;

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
        <div className="w-screen max-w-md bg-[#F3F0EA] text-[#16201B] shadow-2xl flex flex-col justify-between border-l border-[#E2DDD3]">
          {/* Header + Step Progress */}
          <div className="border-b border-[#E2DDD3] bg-[#FFFFFF]">
            <div className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#184B3C]" />
                <h2 id="cart-drawer-title" className="text-base font-black text-[#16201B]">
                  Cart &amp; Inquiry
                </h2>
                <span className="tabular-nums bg-[#184B3C]/15 text-[#184B3C] border border-[#184B3C]/35 text-xs font-black px-2 py-0.5 rounded-md">
                  {totalItems}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] text-[#4A5750] hover:text-[#16201B] flex items-center justify-center transition-colors"
                aria-label="Close cart drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step-by-step confirmation progress */}
            <ol className="px-5 pb-3 grid grid-cols-3 gap-2 text-[10px] font-bold uppercase tracking-wider" aria-label="Checkout progress">
              <li className="flex items-center gap-1.5 text-[#184B3C]">
                <span className="w-4 h-4 rounded-full bg-[#184B3C] text-[#FFFFFF] inline-flex items-center justify-center tabular-nums">1</span>
                <span>Cart &amp; Zone</span>
              </li>
              <li className="flex items-center gap-1.5 text-[#6E7B74]">
                <span className="w-4 h-4 rounded-full bg-[#EAE6DD] text-[#6E7B74] inline-flex items-center justify-center tabular-nums">2</span>
                <span>Pay &amp; Details</span>
              </li>
              <li className="flex items-center gap-1.5 text-[#6E7B74]">
                <span className="w-4 h-4 rounded-full bg-[#EAE6DD] text-[#6E7B74] inline-flex items-center justify-center tabular-nums">3</span>
                <span>Confirmed</span>
              </li>
            </ol>
          </div>

          {/* Delivery Zone Selector */}
          <div className="px-5 py-3.5 bg-[#FAF8F4] border-b border-[#E2DDD3] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#16201B] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#184B3C]" />
                Nepal Delivery Zone
              </span>
              <span className="tabular-nums text-[11px] font-semibold text-[#6E7B74]">{DELIVERY_WINDOW} cold-chain</span>
            </div>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Select delivery zone">
              <button
                type="button"
                onClick={() => setDeliveryZone('kathmandu-valley')}
                aria-pressed={deliveryZone === 'kathmandu-valley'}
                className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                  deliveryZone === 'kathmandu-valley'
                    ? 'bg-[#184B3C]/15 border-[#184B3C] text-[#16201B]'
                    : 'bg-[#FFFFFF] border-[#E2DDD3] text-[#6E7B74] hover:text-[#16201B]'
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
                    ? 'bg-[#184B3C]/15 border-[#184B3C] text-[#16201B]'
                    : 'bg-[#FFFFFF] border-[#E2DDD3] text-[#6E7B74] hover:text-[#16201B]'
                }`}
              >
                <span className="block text-xs font-bold">Outside Valley</span>
                <span className="block text-[10px] opacity-80">Pokhara &amp; Major Nepal Cities</span>
              </button>
            </div>
            <p className="text-[11px] text-[#6E7B74] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span>
                Flat <strong className="text-[#16201B] tabular-nums">रू {SHIPPING_NPR.toLocaleString()}</strong> insured cold-chain · {PAYMENT_SHORT}
              </span>
            </p>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] text-[#6E7B74] mx-auto flex items-center justify-center">
                  <ShoppingBag className="w-7 h-7 opacity-70" />
                </div>
                <h3 className="text-base font-black text-[#16201B]">No direct cart for Rx or peptides</h3>
                <p className="text-xs text-[#6E7B74] max-w-xs mx-auto leading-relaxed">
                  anabolicsnepal.store is an Informational Pharmacy Directory. Direct cart and checkout are disabled for prescription medications, peptides, and controlled substances.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigateTo('shop');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-black transition-colors"
                >
                  Open Pharmacy Directory →
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FFFFFF] rounded-2xl p-3.5 border border-[#E2DDD3] flex gap-3.5 items-start"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    width={72}
                    height={72}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 object-cover rounded-xl flex-none border border-[#E2DDD3] bg-[#FAF8F4]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#16201B] truncate leading-tight">
                        {item.product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-[#6E7B74] hover:text-[#991B1B] p-1 rounded-lg transition-colors"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#6E7B74] mt-0.5 tabular-nums">
                      {item.product.brand && <span className="font-semibold text-[#4A5750]">{item.product.brand} · </span>}
                      {item.selectedVialMg}mg {item.product.category === 'supplies' ? 'Volume' : 'Option'}
                    </p>

                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <span className="tabular-nums text-sm font-black text-[#16201B] block">
                          रू {Math.round(item.unitPriceInr * item.quantity * 1.6).toLocaleString()}
                        </span>
                      </div>

                      {/* Thumb-friendly Quantity Stepper */}
                      <div className="flex items-center border border-[#E2DDD3] rounded-xl bg-[#FAF8F4]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-[#F3F0EA] rounded-l-xl text-[#16201B] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-black text-[#16201B] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-[#F3F0EA] rounded-r-xl text-[#16201B] transition-colors"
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
            <div className="border-t border-[#E2DDD3] bg-[#FFFFFF] p-5 space-y-4">
              {/* Promo Code Form */}
              <form onSubmit={handleApplyPromo} className="space-y-1.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#6E7B74] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Promo code (e.g. NEPAL10)"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-[#16201B] placeholder:text-[#6E7B74] focus:outline-none focus:border-[#184B3C] uppercase font-bold"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] text-xs font-bold rounded-xl transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoFeedback && (
                  <p className={`text-xs ${promoFeedback.success ? 'text-[#184B3C] font-semibold' : 'text-[#991B1B]'}`} role="status">
                    {promoFeedback.message}
                  </p>
                )}
                {couponCode && (
                  <div className="flex items-center justify-between text-xs bg-[#184B3C]/12 border border-[#184B3C]/35 px-3 py-1.5 rounded-xl text-[#184B3C]">
                    <span className="font-bold">Applied: {couponCode}</span>
                    <button type="button" onClick={removeCoupon} className="underline text-[#991B1B] text-[11px] font-bold">
                      Remove
                    </button>
                  </div>
                )}
              </form>

              {/* Live NPR Price Breakdown */}
              <div className="space-y-1.5 text-xs text-[#4A5750]">
                <div className="flex justify-between">
                  <span>Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>
                  <span className="tabular-nums text-[#16201B] font-bold">रू {subtotalNpr.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="block">Cold-Chain Shipping</span>
                    <span className="text-[10px] text-[#6E7B74]">
                      {deliveryZone === 'kathmandu-valley' ? 'Kathmandu Valley Hub' : 'Pokhara & Outside Valley'}
                    </span>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="text-[#16201B] font-bold block">रू {deliveryFeeNpr.toLocaleString()}</span>
                  </div>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-[#184B3C] font-bold">
                    <span>Discount</span>
                    <span className="tabular-nums">- रू {discountNpr.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline text-base font-black text-[#16201B] pt-2.5 border-t border-[#E2DDD3]">
                  <div>
                    <span>Total (NPR)</span>
                  </div>
                  <span className="tabular-nums text-xl text-[#184B3C]">रू {totalNpr.toLocaleString()}</span>
                </div>
              </div>

              <CatalogPricingNote compact />

              {/* Primary Checkout CTA + Guest Option + Secondary WhatsApp Inquiry */}
              <div className="space-y-2">
                {currentUser ? (
                  <>
                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#184B3C] font-semibold">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Signed in as {currentUser.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCheckoutClick('signup')}
                      className="w-full min-h-[46px] py-3 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-sm flex items-center justify-center gap-2 transition-colors"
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
                      className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span className="tabular-nums">Sign Up with Email &amp; Checkout (रू {totalNpr.toLocaleString()})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheckoutClick('guest')}
                      className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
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
                  className="w-full min-h-[40px] py-2 rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] hover:border-[#184B3C] text-[#4A5750] hover:text-[#16201B] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#184B3C]" />
                  <span>Send Cart Inquiry on WhatsApp</span>
                </a>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6E7B74]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" />
                <span>eSewa · Khalti · Fonepay · Bank · 100% Upfront</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
