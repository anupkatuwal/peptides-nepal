import React, { useEffect, useState } from 'react';
import { DELIVERY_WINDOW, PAYMENT_NOTE, SHIPPING_LABEL } from '../lib/storePolicy';
import { useStore, authErrorMessage } from '../context/StoreContext';
import { NEPAL_DISTRICTS } from '../data/initialData';
import { PaymentMethod } from '../types';
import { WalletPaymentCard, WALLETS, isWallet } from '../components/WalletPaymentCard';
import { CatalogPricingNote } from '../components/CatalogPricingNote';
import { makeOrderNumber } from '../lib/orderNumber';
import { isPrescriptionOnly } from '../lib/prescription';
import { MemberApprovalGate } from '../components/MemberApprovalGate';
import { 
  ShieldCheck, 
  ArrowLeft, 
  Check, 
  CreditCard, 
  Truck, 
  QrCode, 
  Smartphone,
  Lock,
  ShoppingBag,
  AlertTriangle,
  Mail,
  UserCheck
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const { isApprovedMember } = useStore();
  if (!isApprovedMember) {
    return (
      <MemberApprovalGate
        title="Members-Only Access Required"
        subtitle="Please register on this website and wait for owner approval before accessing catalog or checkout pages."
      />
    );
  }
  return <ApprovedCheckoutPage />;
};

const ApprovedCheckoutPage: React.FC = () => {
  const { 
    cart, 
    cartSubtotal, 
    cartDeliveryFee, 
    cartDiscount, 
    cartTotal, 
    cartTotalNpr,
    placeOrder, 
    navigateTo, 
    currentUser,
    saveProfile,
    deliveryZone,
    setDeliveryZone,
    signUpWithEmail,
    signInWithEmail,
    signInWithGoogle,
    resetPassword,
  } = useStore();

  const [checkoutMode, setCheckoutMode] = useState<'signup' | 'signin' | 'guest'>(() => {
    try {
      const saved = sessionStorage.getItem('pn_checkout_mode');
      sessionStorage.removeItem('pn_checkout_mode');
      if (saved === 'guest') return 'guest';
    } catch {
      // ignore storage errors
    }
    return 'signup';
  });

  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '98');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [city, setCity] = useState(currentUser?.city || (deliveryZone === 'outside-valley' ? 'Pokhara' : 'Kathmandu'));
  const [district, setDistrict] = useState(currentUser?.district || (deliveryZone === 'outside-valley' ? 'Kaski (Pokhara)' : 'Kathmandu'));
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('esewa');
  const [transactionRef, setTransactionRef] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  // Made once per checkout visit so the customer can write it in the wallet remarks
  // before the order is saved. placeOrder saves the order under this same number.
  const [orderNumber] = useState(makeOrderNumber);
  // Prescription medicines in the cart (growth hormone, GLP-1 family) need the buyer's confirmation.
  const [rxConfirmed, setRxConfirmed] = useState(false);

  const handleZoneChange = (zone: 'kathmandu-valley' | 'outside-valley') => {
    setDeliveryZone(zone);
    if (zone === 'kathmandu-valley') {
      setCity('Kathmandu');
      setDistrict('Kathmandu');
    } else if (['Kathmandu', 'Lalitpur', 'Bhaktapur'].includes(district)) {
      setCity('Pokhara');
      setDistrict('Kaski (Pokhara)');
    }
  };

  // Sign-in finishes after the page opens: fill in saved details the customer has not typed over.
  useEffect(() => {
    if (!currentUser) return;
    setCustomerName(v => v || currentUser.name);
    setEmail(v => v || currentUser.email);
    setPhone(v => (v && v !== '98') ? v : (currentUser.phone || v));
    setAddress(v => v || currentUser.address || '');
    if (currentUser.city) setCity(v => (v && v !== 'Kathmandu') ? v : currentUser.city!);
    if (currentUser.district) setDistrict(v => (v && v !== 'Kathmandu') ? v : currentUser.district!);
  }, [currentUser?.id, currentUser?.phone, currentUser?.address]);

  // Modals

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#F3F0EA] text-[#16201B] mx-auto flex items-center justify-center">
          <ShoppingBag className="w-8 h-8 opacity-70" />
        </div>
        <h1 className="text-xl font-bold text-[#16201B]">Direct Checkout Is Disabled for Rx &amp; Peptides</h1>
        <p className="text-xs text-[#4A5750] leading-relaxed">
          Peptides Nepal (anabolicsnepal.store) operates as an Informational Pharmacy Directory aligned with DDA, FDA, and WHO public guidance. We do not offer direct cart or checkout for prescription medications, peptides, controlled substances, or anabolic steroids.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="px-6 py-2.5 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs font-bold"
          >
            Informational Pharmacy Directory
          </button>
          <button
            type="button"
            onClick={() => navigateTo('locations')}
            className="px-6 py-2.5 rounded-full bg-[#F3F0EA] border border-[#C9C2B5] text-[#16201B] text-xs font-bold"
          >
            Nepal Cities Hub
          </button>
        </div>
      </div>
    );
  }

  const rxItems = cart.filter(item => isPrescriptionOnly(item.product));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rxItems.length > 0 && !rxConfirmed) return;

    // There is no live eSewa/Khalti integration on this site, so every method works the
    // same way: the order is saved as unpaid and the admin confirms the payment by hand.
    // eSewa and Khalti go to the owner's personal wallets (see WalletPaymentCard).
    // The site never asks for a wallet MPIN, password or OTP.
    const order = placeOrder({
      customerName,
      email,
      phone,
      address,
      city,
      district,
      deliveryNotes: rxItems.length > 0
        ? `[Prescription required: customer confirmed a valid prescription for ${rxItems.map(i => i.product.name).join(', ')}. Collect it before dispatch.]${deliveryNotes ? ` ${deliveryNotes}` : ''}`
        : deliveryNotes,
      paymentMethod,
      transactionRef: transactionRef.trim() || undefined,
      orderNumber
    });

    // Remember the delivery details on the account for next time.
    if (currentUser && currentUser.role === 'customer') {
      void saveProfile({ phone, address, city, district });
    }

    navigateTo('order-confirmation', { order });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Breadcrumb + 3-Step Confirmation Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigateTo('shop')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5750] hover:text-[#184B3C]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Continue Shopping</span>
        </button>

        <ol className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-wider" aria-label="Checkout progress">
          <li className="flex items-center gap-1.5 text-[#184B3C]">
            <span className="w-5 h-5 rounded-full bg-[#184B3C]/20 border border-[#184B3C] text-[#184B3C] inline-flex items-center justify-center"><Check className="w-3 h-3" /></span>
            <span>Cart</span>
          </li>
          <li className="flex items-center gap-1.5 text-[#16201B]">
            <span className="w-5 h-5 rounded-full bg-[#184B3C] text-[#FFFFFF] inline-flex items-center justify-center tabular-nums">2</span>
            <span>Details &amp; Payment</span>
          </li>
          <li className="flex items-center gap-1.5 text-[#6E7B74]">
            <span className="w-5 h-5 rounded-full bg-[#F3F0EA] border border-[#E2DDD3] text-[#6E7B74] inline-flex items-center justify-center tabular-nums">3</span>
            <span>Confirmed</span>
          </li>
        </ol>
      </div>

      <div className="border-b border-[#E2DDD3] pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#16201B] tracking-tight">
            Secure Nepal Checkout
          </h1>
          <p className="text-xs text-[#4A5750] mt-1">
            Cold-chain insured delivery across Kathmandu Valley and nationwide Nepal ({DELIVERY_WINDOW}).
          </p>
        </div>

        {/* Synced Delivery Zone Selector */}
        <div className="inline-flex p-1 rounded-xl bg-[#FFFFFF] border border-[#E2DDD3] text-xs font-bold" role="group" aria-label="Delivery zone">
          <button
            type="button"
            onClick={() => handleZoneChange('kathmandu-valley')}
            aria-pressed={deliveryZone === 'kathmandu-valley'}
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              deliveryZone === 'kathmandu-valley'
                ? 'bg-[#184B3C] text-[#FFFFFF]'
                : 'text-[#4A5750] hover:text-[#16201B]'
            }`}
          >
            Kathmandu Valley
          </button>
          <button
            type="button"
            onClick={() => handleZoneChange('outside-valley')}
            aria-pressed={deliveryZone === 'outside-valley'}
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              deliveryZone === 'outside-valley'
                ? 'bg-[#184B3C] text-[#FFFFFF]'
                : 'text-[#4A5750] hover:text-[#16201B]'
            }`}
          >
            Outside Valley (Pokhara &amp; Nepal)
          </button>
        </div>
      </div>

      {/* Checkout Account Status / Mode Banner */}
      {currentUser ? (
        <div className="rounded-2xl bg-[#10B981]/10 border border-[#184B3C]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#14532D] font-semibold">
            <UserCheck className="w-4 h-4 text-[#184B3C]" />
            <span>Signed in as <strong>{currentUser.email}</strong> — order will be saved to your account.</span>
          </div>
        </div>
      ) : checkoutMode === 'guest' ? (
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#4A5750]">
            <Mail className="w-4 h-4 text-[#184B3C]" />
            <span>Checking out as <strong className="text-[#16201B]">Guest</strong>. Enter your email below for order confirmation &amp; tracking.</span>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutMode('signup')}
            className="font-bold text-[#184B3C] hover:underline"
          >
            Sign up / Sign in with Email instead
          </button>
        </div>
      ) : null}

      {!currentUser && checkoutMode !== 'guest' && (
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#E2DDD3] shadow-xs max-w-2xl space-y-5">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#184B3C]">Step 1 · Account or Guest</span>
            <h2 className="text-xl font-black text-[#16201B]">
              Sign up with your email or checkout as a guest
            </h2>
            <p className="text-xs text-[#4A5750]">
              Create an account with your email to save delivery details and track orders, or continue as a guest.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F3F0EA] rounded-xl text-xs font-bold" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={checkoutMode === 'signup'}
              onClick={() => { setCheckoutMode('signup'); setAuthError(''); setAuthNotice(''); }}
              className={`py-2.5 px-2 rounded-lg transition-colors ${
                checkoutMode === 'signup' ? 'bg-[#184B3C] text-[#FFFFFF]' : 'text-[#4A5750] hover:text-[#16201B]'
              }`}
            >
              Sign Up (Email)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={checkoutMode === 'signin'}
              onClick={() => { setCheckoutMode('signin'); setAuthError(''); setAuthNotice(''); }}
              className={`py-2.5 px-2 rounded-lg transition-colors ${
                checkoutMode === 'signin' ? 'bg-[#184B3C] text-[#FFFFFF]' : 'text-[#4A5750] hover:text-[#16201B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={false}
              onClick={() => { setCheckoutMode('guest'); setAuthError(''); setAuthNotice(''); }}
              className="py-2.5 px-2 rounded-lg text-[#4A5750] hover:text-[#16201B] hover:bg-[#EAE6DD] transition-colors"
            >
              Guest Checkout →
            </button>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthBusy(true);
              setAuthError('');
              setAuthNotice('');
              try {
                if (checkoutMode === 'signup') {
                  if (customerName.trim().length < 2) {
                    setAuthError('Enter your full name.');
                    return;
                  }
                  if (!/^\+?[0-9 -]{7,20}$/.test(phone.trim())) {
                    setAuthError('Enter a valid Nepal phone number, e.g. 98XXXXXXXX.');
                    return;
                  }
                  if (authPassword.length < 6) {
                    setAuthError('Use a password with at least 6 characters.');
                    return;
                  }
                  await signUpWithEmail({ name: customerName, email, password: authPassword, phone });
                } else {
                  await signInWithEmail(email, authPassword);
                }
              } catch (err) {
                setAuthError(authErrorMessage(err));
              } finally {
                setAuthBusy(false);
              }
            }}
            className="space-y-3.5 text-xs"
          >
            {checkoutMode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-[#16201B] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B]"
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#16201B] mb-1">Nepal Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-mono"
                    placeholder="98XXXXXXXX"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-bold text-[#16201B] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B]"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block font-bold text-[#16201B] mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B]"
                  placeholder={checkoutMode === 'signup' ? 'At least 6 characters' : 'Your password'}
                />
              </div>
            </div>

            {checkoutMode === 'signin' && (
              <button
                type="button"
                onClick={async () => {
                  if (!email.trim()) {
                    setAuthError('Enter your email address first to reset your password.');
                    return;
                  }
                  setAuthBusy(true);
                  setAuthError('');
                  try {
                    await resetPassword(email);
                    setAuthNotice(`If an account exists for ${email.trim()}, a password reset link has been sent.`);
                  } catch (err) {
                    setAuthError(authErrorMessage(err));
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="text-xs font-bold text-[#184B3C] hover:underline"
              >
                Forgot password?
              </button>
            )}

            {authError && <p className="text-xs text-[#991B1B] font-medium" role="alert">{authError}</p>}
            {authNotice && <p className="text-xs text-[#184B3C] font-medium" role="status">{authNotice}</p>}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                disabled={authBusy}
                className="flex-1 py-3 px-4 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-xs disabled:opacity-50 transition-colors"
              >
                {authBusy
                  ? 'Please wait…'
                  : checkoutMode === 'signup'
                    ? 'Sign Up with Email & Continue'
                    : 'Sign In & Continue'}
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  setAuthError('');
                  try {
                    await signInWithGoogle();
                  } catch (err) {
                    setAuthError(authErrorMessage(err));
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="py-3 px-4 rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] hover:border-[#184B3C] text-[#16201B] font-bold text-xs disabled:opacity-50 transition-colors"
              >
                Continue with Google
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-[#EAE6DD] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#6E7B74]">Prefer not to create an account?</span>
            <button
              type="button"
              onClick={() => setCheckoutMode('guest')}
              className="px-4 py-2 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] font-bold text-xs transition-colors"
            >
              Checkout as Guest →
            </button>
          </div>
        </div>
      )}

      {(currentUser || checkoutMode === 'guest') && (
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Form: Customer & Shipping Details */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Customer Contact */}
          <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#E2DDD3] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#16201B] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs flex items-center justify-center font-bold">1</span>
              <span>Customer Information</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#16201B] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-medium"
                  placeholder="e.g. Aarav Sharma"
                />
              </div>

              <div>
                <label className="block font-bold text-[#16201B] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-medium"
                  placeholder="name@example.com"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#16201B] mb-1">Nepal Mobile Number (for Courier &amp; OTP) *</label>
                <input
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-mono font-bold"
                  placeholder="98XXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Delivery Address */}
          <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#E2DDD3] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#16201B] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs flex items-center justify-center font-bold">2</span>
              <span>Delivery Address in Nepal</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#16201B] mb-1">District / Region *</label>
                <select
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    if (e.target.value.includes('Kathmandu')) setCity('Kathmandu');
                    else if (e.target.value.includes('Lalitpur')) setCity('Lalitpur');
                    else if (e.target.value.includes('Bhaktapur')) setCity('Bhaktapur');
                    else if (e.target.value.includes('Pokhara')) setCity('Pokhara');
                  }}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-medium"
                >
                  {NEPAL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#16201B] mb-1">City / Municipality *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-medium"
                  placeholder="e.g. Kathmandu, Lalitpur, Pokhara"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#16201B] mb-1">Street Address &amp; Nearby Landmark *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B] font-medium"
                  placeholder="e.g. Baluwatar, Near Embassy, Ward 4, House #12"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#16201B] mb-1">Courier Delivery Instructions (Optional)</label>
                <textarea
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl focus:outline-none focus:border-[#184B3C] text-[#16201B]"
                  placeholder="e.g. Call before coming; leave with security guard if unavailable"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Payment Method Selector */}
          <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#E2DDD3] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#16201B] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs flex items-center justify-center font-bold">3</span>
              <span>Payment Option</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* eSewa */}
              <label 
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'esewa'
                    ? 'border-[#60BB46] bg-[#60BB46]/10 shadow-xs'
                    : 'border-[#E2DDD3] bg-[#FAF8F4] hover:bg-[#F3F0EA]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="esewa"
                  checked={paymentMethod === 'esewa'}
                  onChange={() => setPaymentMethod('esewa')}
                  className="mt-1 text-[#60BB46] focus:ring-0"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-[#16201B]">
                    <span className="w-4 h-4 rounded-full bg-[#60BB46] text-white flex items-center justify-center text-[10px] font-black">e</span>
                    <span>eSewa Wallet / QR</span>
                  </div>
                  <p className="text-[11px] text-[#4A5750] mt-0.5">Scan our QR or send to eSewa ID {WALLETS.esewa.walletId}</p>
                </div>
              </label>

              {/* Khalti */}
              <label 
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'khalti'
                    ? 'border-[#5C2D91] bg-[#5C2D91]/10 shadow-xs'
                    : 'border-[#E2DDD3] bg-[#FAF8F4] hover:bg-[#F3F0EA]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="khalti"
                  checked={paymentMethod === 'khalti'}
                  onChange={() => setPaymentMethod('khalti')}
                  className="mt-1 text-[#5C2D91] focus:ring-0"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-[#16201B]">
                    <span className="w-4 h-4 rounded-full bg-[#5C2D91] text-white flex items-center justify-center text-[10px] font-black">K</span>
                    <span>Khalti Digital Wallet</span>
                  </div>
                  <p className="text-[11px] text-[#4A5750] mt-0.5">Scan our QR or send to Khalti ID {WALLETS.khalti.walletId}</p>
                </div>
              </label>

              {/* No COD Notice Box */}
              <div className="p-4 rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/12/80 flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-red-200 text-[#991B1B] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  ✕
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-red-900">
                    <span>Pre-booking in advance only · No Cash on Delivery (COD)</span>
                  </div>
                  <p className="text-[11px] text-[#991B1B] mt-0.5 leading-relaxed">
                    {PAYMENT_NOTE} If the order is not delivered within {DELIVERY_WINDOW}, the full amount is refunded.
                  </p>
                </div>
              </div>

              {/* Bank Transfer / Fonepay */}
              <label 
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'bank_transfer'
                    ? 'border-[#184B3C] bg-[#0E2A23]/10 shadow-xs'
                    : 'border-[#E2DDD3] bg-[#FAF8F4] hover:bg-[#F3F0EA]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank_transfer"
                  checked={paymentMethod === 'bank_transfer'}
                  onChange={() => setPaymentMethod('bank_transfer')}
                  className="mt-1 text-[#16201B] focus:ring-0"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-[#16201B]">
                    <QrCode className="w-4 h-4 text-[#16201B]" />
                    <span>Bank Transfer</span>
                  </div>
                  <p className="text-[11px] text-[#4A5750] mt-0.5">We send our bank account details on WhatsApp after you order</p>
                </div>
              </label>
            </div>

            {/* eSewa / Khalti: QR, wallet ID, amount and order number (manual personal-wallet payment) */}
            {isWallet(paymentMethod) && (
              <WalletPaymentCard
                method={paymentMethod}
                amountNpr={cartTotalNpr}
                orderNumber={orderNumber}
                customerName={customerName.trim() || undefined}
              />
            )}

            {/* Ask for QR or Bank Account Info Box */}
            <div className="bg-[#F3F0EA] border border-[#C9C2B5] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <QrCode className="w-5 h-5 text-[#184B3C] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-[#16201B]">
                    How payment works
                  </h3>
                  <p className="text-[11px] text-[#4A5750] leading-relaxed">
                    {isWallet(paymentMethod)
                      ? `Pay with the ${WALLETS[paymentMethod].label} details above and place your order, or place your order first and pay from the confirmation page. Either way, write Order Number ${orderNumber} in the remarks. Once your payment arrives, we confirm your order and send it. Questions? Message us:`
                      : "Place your order first. We'll then send you our payment details on WhatsApp or email. Once your payment arrives, we confirm your order and send it. You can also message us now:"}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <a
                  href={`https://wa.me/9779808318864?text=${encodeURIComponent(
                    isWallet(paymentMethod)
                      ? `Namaste! I am checking out on Peptides Nepal. Order Number: ${orderNumber}. Total: रू ${cartTotalNpr.toLocaleString()} NPR, paying by ${WALLETS[paymentMethod].label}. Please confirm the current price before I pay.`
                      : `Namaste! I am checking out on Peptides Nepal. Total: रू ${cartTotalNpr.toLocaleString()} NPR. Please provide your active Payment QR code or Bank Account number.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-all shadow-xs"
                >
                  <span>Message us on WhatsApp (+977 9808318864)</span>
                </a>
                <a
                  href="mailto:peptidesnepal2026@gmail.com?subject=Peptides%20Nepal%20Payment%20QR%20Request"
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2DDD3] text-[#16201B] hover:bg-[#FAF8F4] text-xs font-bold transition-all text-center"
                >
                  <span>Email: peptidesnepal2026@gmail.com</span>
                </a>
              </div>

              {(
                <div className="pt-2 border-t border-[#E2DDD3] space-y-1.5">
                  <label className="block text-[11px] font-bold text-[#16201B]">
                    Payment reference (optional — only if you've already paid)
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    maxLength={100}
                    placeholder="e.g. eSewa or bank transaction ID"
                    className="w-full p-2.5 bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl text-xs text-[#16201B] focus:outline-none focus:border-[#184B3C]"
                  />
                  <p className="text-[10px] text-[#6E7B74]">
                    After paying, send us the payment screenshot on WhatsApp so we can confirm your order quickly.
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Sticky Order Summary Card */}
        <div className="lg:col-span-5 bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#E2DDD3] shadow-sm space-y-6 lg:sticky lg:top-24">
          <div className="border-b border-[#EAE6DD] pb-3 space-y-2">
            <h2 className="text-lg font-bold text-[#16201B]">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>
            <p className="text-xs text-[#4A5750]">Prices in Nepali rupees (रू NPR)</p>
            <p className="text-[11px] text-[#4A5750]">
              Order Number: <strong className="font-mono text-[#16201B]">{orderNumber}</strong>
            </p>

            {/* Mandatory Policy Banner */}
            <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/45 rounded-xl p-3 text-xs text-[#92400E] space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span>100% Complete Payment Required (No COD)</span>
              </div>
              <p className="text-[11px] text-[#B45309] leading-relaxed">
                Orders are shipped only after full payment is confirmed. Flat {SHIPPING_LABEL} shipping &amp; handling covers insured cross-border cold-chain courier from our Delhi and Mumbai partner companies ({DELIVERY_WINDOW} across Nepal). Not delivered in that window? Money back.
              </p>
            </div>
          </div>

          {/* Cart items preview */}
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between items-center text-xs gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#16201B] truncate">{item.product.name}</p>
                  <p className="text-[#4A5750]">
                    {item.product.brand && <span className="font-semibold">{item.product.brand} · </span>}
                    {item.selectedVialMg}mg · Qty: {item.quantity}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#16201B] whitespace-nowrap block">
                    रू {Math.round(item.unitPriceInr * item.quantity * 1.6).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Price Breakdown */}
          <div className="border-t border-[#EAE6DD] pt-4 space-y-2 text-xs text-[#4A5750]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-bold text-[#16201B]">रू {Math.round(cartSubtotal * 1.6).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-start">
              <div>
                <span className="block font-medium">Shipping &amp; Handling</span>
                <span className="text-[10px] text-[#6E7B74]">Direct Delhi &amp; Mumbai to Nepal Cold-Chain ({DELIVERY_WINDOW})</span>
              </div>
              <div className="text-right">
                <span className="font-bold text-[#16201B]">रू {Math.round(cartDeliveryFee * 1.6).toLocaleString()}</span>
                <span className="text-[10px] text-[#6E7B74] block">₹ {cartDeliveryFee.toLocaleString()} INR</span>
              </div>
            </div>
            {cartDiscount > 0 && (
              <div className="flex justify-between text-[#184B3C] font-bold">
                <span>Partner Discount Applied</span>
                <span>- रू {Math.round(cartDiscount * 1.6).toLocaleString()}</span>
              </div>
            )}
            <div className="border-t border-[#EAE6DD] pt-3 flex justify-between items-baseline text-base font-bold text-[#16201B]">
              <span>Payable Total:</span>
              <span className="text-2xl font-black">रू {cartTotalNpr.toLocaleString()}</span>
            </div>
            <CatalogPricingNote compact className="mt-2" />
          </div>

          {rxItems.length > 0 && (
            <div className="rounded-2xl border border-[#EF4444]/45 bg-[#EF4444]/12 p-4 text-sm text-[#991B1B] space-y-2">
              <p className="font-bold">℞ Valid prescription required</p>
              <p>
                {rxItems.map(i => i.product.name).join(', ')} {rxItems.length === 1 ? 'is a prescription medicine' : 'are prescription medicines'}.
                Your order is dispatched only after we receive a valid prescription from a registered doctor.
                Send it on WhatsApp or by email after placing the order.
              </p>
              <label className="flex items-start gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={rxConfirmed}
                  onChange={e => setRxConfirmed(e.target.checked)}
                  className="mt-1"
                />
                <span>I have a valid prescription for {rxItems.length === 1 ? 'this medicine' : 'these medicines'} and will share it before dispatch.</span>
              </label>
            </div>
          )}

          {/* Place Order CTA Button */}
          <button
            type="submit"
            className="w-full py-4 rounded-full bg-[#0E2A23] hover:bg-[#0A1F19] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>
              {`Place Order (रू ${cartTotalNpr.toLocaleString()})`}
            </span>
          </button>

          <div className="text-[11px] text-[#6E7B74] text-center space-y-1">
            <p className="flex items-center justify-center gap-1 text-[#184B3C] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Insulated Cold Pack &amp; Discreet Courier</span>
            </p>
            <p className="font-medium text-[#16201B]">
              Direct dispatch from our Delhi and Mumbai partner companies. Delivery in Nepal takes {DELIVERY_WINDOW}. Not delivered in that window? Money back.
            </p>
          </div>
        </div>

      </form>
      )}

    </div>
  );
};
