import React, { useEffect, useState } from 'react';
import { useStore, authErrorMessage } from '../context/StoreContext';
import { NEPAL_DISTRICTS } from '../data/initialData';
import { PaymentMethod } from '../types';
import { WalletPaymentCard, WALLETS, isWallet } from '../components/WalletPaymentCard';
import { CatalogPricingNote } from '../components/CatalogPricingNote';
import { makeOrderNumber } from '../lib/orderNumber';
import { isPrescriptionOnly } from '../lib/prescription';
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
        <div className="w-16 h-16 rounded-full bg-[#16201C] text-[#F2F7F4] mx-auto flex items-center justify-center">
          <ShoppingBag className="w-8 h-8 opacity-70" />
        </div>
        <h1 className="text-xl font-bold text-[#F2F7F4]">Your cart is empty</h1>
        <p className="text-xs text-[#B4C7BE]">Add peptides to your cart before proceeding to checkout.</p>
        <button
          onClick={() => navigateTo('shop')}
          className="px-6 py-2.5 rounded-full bg-[#34D399] text-[#04150F] text-xs font-bold"
        >
          Return to Catalog
        </button>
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B4C7BE] hover:text-[#34D399]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Continue Shopping</span>
        </button>

        <ol className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-wider" aria-label="Checkout progress">
          <li className="flex items-center gap-1.5 text-[#34D399]">
            <span className="w-5 h-5 rounded-full bg-[#34D399]/20 border border-[#34D399] text-[#34D399] inline-flex items-center justify-center"><Check className="w-3 h-3" /></span>
            <span>Cart</span>
          </li>
          <li className="flex items-center gap-1.5 text-[#F2F7F4]">
            <span className="w-5 h-5 rounded-full bg-[#34D399] text-[#04150F] inline-flex items-center justify-center tabular-nums">2</span>
            <span>Details &amp; Payment</span>
          </li>
          <li className="flex items-center gap-1.5 text-[#849D92]">
            <span className="w-5 h-5 rounded-full bg-[#16201C] border border-[#273831] text-[#849D92] inline-flex items-center justify-center tabular-nums">3</span>
            <span>Confirmed</span>
          </li>
        </ol>
      </div>

      <div className="border-b border-[#273831] pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#F2F7F4] tracking-tight">
            Secure Nepal Checkout
          </h1>
          <p className="text-xs text-[#B4C7BE] mt-1">
            Cold-chain insured delivery across Kathmandu Valley and nationwide Nepal (10–14 days).
          </p>
        </div>

        {/* Synced Delivery Zone Selector */}
        <div className="inline-flex p-1 rounded-xl bg-[#111815] border border-[#273831] text-xs font-bold" role="group" aria-label="Delivery zone">
          <button
            type="button"
            onClick={() => handleZoneChange('kathmandu-valley')}
            aria-pressed={deliveryZone === 'kathmandu-valley'}
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              deliveryZone === 'kathmandu-valley'
                ? 'bg-[#34D399] text-[#04150F]'
                : 'text-[#B4C7BE] hover:text-[#F2F7F4]'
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
                ? 'bg-[#34D399] text-[#04150F]'
                : 'text-[#B4C7BE] hover:text-[#F2F7F4]'
            }`}
          >
            Outside Valley (Pokhara &amp; Nepal)
          </button>
        </div>
      </div>

      {/* Checkout Account Status / Mode Banner */}
      {currentUser ? (
        <div className="rounded-2xl bg-[#10B981]/10 border border-[#34D399]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#A7F3D0] font-semibold">
            <UserCheck className="w-4 h-4 text-[#34D399]" />
            <span>Signed in as <strong>{currentUser.email}</strong> — order will be saved to your account.</span>
          </div>
        </div>
      ) : checkoutMode === 'guest' ? (
        <div className="rounded-2xl bg-[#111815] border border-[#273831] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#B4C7BE]">
            <Mail className="w-4 h-4 text-[#34D399]" />
            <span>Checking out as <strong className="text-[#F2F7F4]">Guest</strong>. Enter your email below for order confirmation &amp; tracking.</span>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutMode('signup')}
            className="font-bold text-[#34D399] hover:underline"
          >
            Sign up / Sign in with Email instead
          </button>
        </div>
      ) : null}

      {!currentUser && checkoutMode !== 'guest' && (
        <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-xs max-w-2xl space-y-5">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#34D399]">Step 1 · Account or Guest</span>
            <h2 className="text-xl font-black text-[#F2F7F4]">
              Sign up with your email or checkout as a guest
            </h2>
            <p className="text-xs text-[#B4C7BE]">
              Create an account with your email to save delivery details and track orders, or continue as a guest.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#16201C] rounded-xl text-xs font-bold" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={checkoutMode === 'signup'}
              onClick={() => { setCheckoutMode('signup'); setAuthError(''); setAuthNotice(''); }}
              className={`py-2.5 px-2 rounded-lg transition-colors ${
                checkoutMode === 'signup' ? 'bg-[#34D399] text-[#04150F]' : 'text-[#B4C7BE] hover:text-[#F2F7F4]'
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
                checkoutMode === 'signin' ? 'bg-[#34D399] text-[#04150F]' : 'text-[#B4C7BE] hover:text-[#F2F7F4]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={false}
              onClick={() => { setCheckoutMode('guest'); setAuthError(''); setAuthNotice(''); }}
              className="py-2.5 px-2 rounded-lg text-[#B4C7BE] hover:text-[#F2F7F4] hover:bg-[#1C2823] transition-colors"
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
                  <label className="block font-bold text-[#F2F7F4] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4]"
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Nepal Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-mono"
                    placeholder="98XXXXXXXX"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4]"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4]"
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
                className="text-xs font-bold text-[#34D399] hover:underline"
              >
                Forgot password?
              </button>
            )}

            {authError && <p className="text-xs text-[#FCA5A5] font-medium" role="alert">{authError}</p>}
            {authNotice && <p className="text-xs text-[#34D399] font-medium" role="status">{authNotice}</p>}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                disabled={authBusy}
                className="flex-1 py-3 px-4 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-black text-xs disabled:opacity-50 transition-colors"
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
                className="py-3 px-4 rounded-xl bg-[#16201C] border border-[#273831] hover:border-[#34D399] text-[#F2F7F4] font-bold text-xs disabled:opacity-50 transition-colors"
              >
                Continue with Google
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-[#1C2823] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#849D92]">Prefer not to create an account?</span>
            <button
              type="button"
              onClick={() => setCheckoutMode('guest')}
              className="px-4 py-2 rounded-xl bg-[#16201C] border border-[#395147] hover:border-[#34D399] text-[#F2F7F4] font-bold text-xs transition-colors"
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
          <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#F2F7F4] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#34D399] text-[#04150F] text-xs flex items-center justify-center font-bold">1</span>
              <span>Customer Information</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-medium"
                  placeholder="e.g. Aarav Sharma"
                />
              </div>

              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-medium"
                  placeholder="name@example.com"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#F2F7F4] mb-1">Nepal Mobile Number (for Courier &amp; OTP) *</label>
                <input
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-mono font-bold"
                  placeholder="98XXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Delivery Address */}
          <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#F2F7F4] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#34D399] text-[#04150F] text-xs flex items-center justify-center font-bold">2</span>
              <span>Delivery Address in Nepal</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">District / Region *</label>
                <select
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    if (e.target.value.includes('Kathmandu')) setCity('Kathmandu');
                    else if (e.target.value.includes('Lalitpur')) setCity('Lalitpur');
                    else if (e.target.value.includes('Bhaktapur')) setCity('Bhaktapur');
                    else if (e.target.value.includes('Pokhara')) setCity('Pokhara');
                  }}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-medium"
                >
                  {NEPAL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">City / Municipality *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-medium"
                  placeholder="e.g. Kathmandu, Lalitpur, Pokhara"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#F2F7F4] mb-1">Street Address &amp; Nearby Landmark *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4] font-medium"
                  placeholder="e.g. Baluwatar, Near Embassy, Ward 4, House #12"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#F2F7F4] mb-1">Courier Delivery Instructions (Optional)</label>
                <textarea
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl focus:outline-none focus:border-[#34D399] text-[#F2F7F4]"
                  placeholder="e.g. Call before coming; leave with security guard if unavailable"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Payment Method Selector */}
          <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#F2F7F4] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#34D399] text-[#04150F] text-xs flex items-center justify-center font-bold">3</span>
              <span>Payment Option</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* eSewa */}
              <label 
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'esewa'
                    ? 'border-[#60BB46] bg-[#60BB46]/10 shadow-xs'
                    : 'border-[#273831] bg-[#090D0B] hover:bg-[#16201C]'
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
                  <div className="flex items-center gap-1.5 font-bold text-[#F2F7F4]">
                    <span className="w-4 h-4 rounded-full bg-[#60BB46] text-white flex items-center justify-center text-[10px] font-black">e</span>
                    <span>eSewa Wallet / QR</span>
                  </div>
                  <p className="text-[11px] text-[#B4C7BE] mt-0.5">Scan our QR or send to eSewa ID {WALLETS.esewa.walletId}</p>
                </div>
              </label>

              {/* Khalti */}
              <label 
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'khalti'
                    ? 'border-[#5C2D91] bg-[#5C2D91]/10 shadow-xs'
                    : 'border-[#273831] bg-[#090D0B] hover:bg-[#16201C]'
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
                  <div className="flex items-center gap-1.5 font-bold text-[#F2F7F4]">
                    <span className="w-4 h-4 rounded-full bg-[#5C2D91] text-white flex items-center justify-center text-[10px] font-black">K</span>
                    <span>Khalti Digital Wallet</span>
                  </div>
                  <p className="text-[11px] text-[#B4C7BE] mt-0.5">Scan our QR or send to Khalti ID {WALLETS.khalti.walletId}</p>
                </div>
              </label>

              {/* No COD Notice Box */}
              <div className="p-4 rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/12/80 flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-red-200 text-[#FCA5A5] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  ✕
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-red-900">
                    <span>No Cash on Delivery (COD)</span>
                  </div>
                  <p className="text-[11px] text-[#FCA5A5] mt-0.5 leading-relaxed">
                    Due to cross-border cold-chain customs clearance from Delhi, all orders must be paid 100% upfront. Orders are placed strictly after complete payment.
                  </p>
                </div>
              </div>

              {/* Bank Transfer / Fonepay */}
              <label 
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'bank_transfer'
                    ? 'border-[#34D399] bg-[#0E2A23]/10 shadow-xs'
                    : 'border-[#273831] bg-[#090D0B] hover:bg-[#16201C]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank_transfer"
                  checked={paymentMethod === 'bank_transfer'}
                  onChange={() => setPaymentMethod('bank_transfer')}
                  className="mt-1 text-[#F2F7F4] focus:ring-0"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-[#F2F7F4]">
                    <QrCode className="w-4 h-4 text-[#F2F7F4]" />
                    <span>Bank Transfer</span>
                  </div>
                  <p className="text-[11px] text-[#B4C7BE] mt-0.5">We send our bank account details on WhatsApp after you order</p>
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
            <div className="bg-[#0D1310] border border-[#395147] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <QrCode className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-[#F2F7F4]">
                    How payment works
                  </h3>
                  <p className="text-[11px] text-[#B4C7BE] leading-relaxed">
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
                      ? `Namaste! I am checking out on Peptides Nepal. Order Number: ${orderNumber}. Total: रू ${cartTotalNpr} NPR (₹${cartTotal} INR), paying by ${WALLETS[paymentMethod].label}. Please confirm the current price before I pay.`
                      : `Namaste! I am checking out on Peptides Nepal. Total: ₹${cartTotal} INR (~ रू ${Math.round(
                          cartTotal * 1.6
                        )} NPR). Please provide your active Payment QR code or Bank Account number.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-all shadow-xs"
                >
                  <span>Message us on WhatsApp (+977 9808318864)</span>
                </a>
                <a
                  href="mailto:peptidesnepal2026@gmail.com?subject=Peptides%20Nepal%20Payment%20QR%20Request"
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#111815] border border-[#273831] text-[#F2F7F4] hover:bg-[#090D0B] text-xs font-bold transition-all text-center"
                >
                  <span>Email: peptidesnepal2026@gmail.com</span>
                </a>
              </div>

              {(
                <div className="pt-2 border-t border-[#273831] space-y-1.5">
                  <label className="block text-[11px] font-bold text-[#F2F7F4]">
                    Payment reference (optional — only if you've already paid)
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    maxLength={100}
                    placeholder="e.g. eSewa or bank transaction ID"
                    className="w-full p-2.5 bg-[#111815] border border-[#273831] rounded-xl text-xs text-[#F2F7F4] focus:outline-none focus:border-[#34D399]"
                  />
                  <p className="text-[10px] text-[#849D92]">
                    After paying, send us the payment screenshot on WhatsApp so we can confirm your order quickly.
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Sticky Order Summary Card */}
        <div className="lg:col-span-5 bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-sm space-y-6 lg:sticky lg:top-24">
          <div className="border-b border-[#1C2823] pb-3 space-y-2">
            <h2 className="text-lg font-bold text-[#F2F7F4]">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>
            <p className="text-xs text-[#B4C7BE]">Prices in Nepali rupees (रू NPR)</p>
            <p className="text-[11px] text-[#B4C7BE]">
              Order Number: <strong className="font-mono text-[#F2F7F4]">{orderNumber}</strong>
            </p>

            {/* Mandatory Policy Banner */}
            <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/45 rounded-xl p-3 text-xs text-[#FDE68A] space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span>100% Complete Payment Required (No COD)</span>
              </div>
              <p className="text-[11px] text-[#FBBF24] leading-relaxed">
                Orders are shipped only after full payment is confirmed. Flat रू 7,200 (₹4,500 INR) shipping &amp; handling fee covers insured cross-border cold-chain courier directly from our Delhi partner company (min. 10–14 days delivery across Nepal).
              </p>
            </div>
          </div>

          {/* Cart items preview */}
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between items-center text-xs gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#F2F7F4] truncate">{item.product.name}</p>
                  <p className="text-[#B4C7BE]">
                    {item.product.brand && <span className="font-semibold">{item.product.brand} · </span>}
                    {item.selectedVialMg}mg · Qty: {item.quantity}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#F2F7F4] whitespace-nowrap block">
                    रू {Math.round(item.unitPriceInr * item.quantity * 1.6).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#849D92]">
                    ₹ {(item.unitPriceInr * item.quantity).toLocaleString()} INR
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Price Breakdown */}
          <div className="border-t border-[#1C2823] pt-4 space-y-2 text-xs text-[#B4C7BE]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-bold text-[#F2F7F4]">रू {Math.round(cartSubtotal * 1.6).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-start">
              <div>
                <span className="block font-medium">Shipping &amp; Handling</span>
                <span className="text-[10px] text-[#849D92]">Direct Delhi to Nepal Cold-Chain (10–14 Days)</span>
              </div>
              <div className="text-right">
                <span className="font-bold text-[#F2F7F4]">रू {Math.round(cartDeliveryFee * 1.6).toLocaleString()}</span>
                <span className="text-[10px] text-[#849D92] block">₹ {cartDeliveryFee.toLocaleString()} INR</span>
              </div>
            </div>
            {cartDiscount > 0 && (
              <div className="flex justify-between text-[#34D399] font-bold">
                <span>Partner Discount Applied</span>
                <span>- रू {Math.round(cartDiscount * 1.6).toLocaleString()}</span>
              </div>
            )}
            <div className="border-t border-[#1C2823] pt-3 flex justify-between items-baseline text-base font-bold text-[#F2F7F4]">
              <div>
                <span>Payable Total:</span>
                <span className="text-xs text-[#849D92] font-normal block">
                  ₹ {cartTotal.toLocaleString()} INR (at 1:1.60 peg)
                </span>
              </div>
              <span className="text-2xl font-black">रू {cartTotalNpr.toLocaleString()}</span>
            </div>
            <CatalogPricingNote compact className="mt-2" />
          </div>

          {rxItems.length > 0 && (
            <div className="rounded-2xl border border-[#EF4444]/45 bg-[#EF4444]/12 p-4 text-sm text-[#FCA5A5] space-y-2">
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

          <div className="text-[11px] text-[#849D92] text-center space-y-1">
            <p className="flex items-center justify-center gap-1 text-[#34D399] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Insulated Cold Pack &amp; Discreet Courier</span>
            </p>
            <p className="font-medium text-[#F2F7F4]">
              Direct dispatch from our Delhi partner company. Delivery in Nepal takes a minimum of 10 days (typically 10–14 days).
            </p>
          </div>
        </div>

      </form>
      )}

    </div>
  );
};
