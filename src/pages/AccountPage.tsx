import React, { useState } from 'react';
import { useStore, authErrorMessage } from '../context/StoreContext';
import { AuthPanel } from '../components/AuthPanel';
import { WHATSAPP_HELP_URL } from '../components/AskUsNote';
import { Package, MapPin, Phone, Mail, LogOut, ShieldCheck, Clock, ShieldAlert, RefreshCw } from 'lucide-react';
import { Order } from '../types';

export const AccountPage: React.FC = () => {
  const {
    currentUser,
    authReady,
    emailVerified,
    approvalStatus,
    isApprovedMember,
    resendVerification,
    refreshAuthUser,
    orders,
    customerOrders,
    logout,
    navigateTo,
  } = useStore();
  const [trackInput, setTrackInput] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [trackError, setTrackError] = useState('');
  const [verifyNote, setVerifyNote] = useState('');

  // Orders for this account: from Firestore (any device) plus ones placed in this browser.
  const email = currentUser?.email.toLowerCase() || '';
  const byId = new Map<string, Order>();
  [...orders.filter(o => currentUser?.role === 'admin' || (email && o.email.toLowerCase() === email)), ...customerOrders]
    .forEach(o => byId.set(o.id, o));
  const userOrders = [...byId.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const allOrders = [...orders, ...customerOrders];

  const handleResend = async () => {
    try {
      await resendVerification();
      setVerifyNote('Sent. Check your inbox and spam folder, then click "I verified my email".');
    } catch (e) {
      setVerifyNote(authErrorMessage(e));
    }
  };

  const handleRefreshVerify = async () => {
    const ok = await refreshAuthUser();
    setVerifyNote(ok ? 'Email confirmed! Your registration is now submitted for owner approval.' : 'Still unverified — open the link from your inbox first.');
  };

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    const found = allOrders.find(
      o => o.orderNumber.toLowerCase() === trackInput.trim().toLowerCase() ||
           o.trackingNumber.toLowerCase() === trackInput.trim().toLowerCase()
    );
    if (found) {
      setTrackedOrder(found);
      setTrackError('');
    } else {
      setTrackError(`No order found matching "${trackInput}".`);
      setTrackedOrder(null);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6" aria-busy="true" aria-label="Loading your account">
        <div className="h-8 w-48 rounded-xl skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 rounded-3xl skeleton" />
          <div className="md:col-span-2 h-44 rounded-3xl skeleton" />
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthPanel initialMode="signup" />;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">

      {!emailVerified && (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/35 rounded-2xl p-4 text-sm text-[#92400E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            Please confirm your email. We sent a link to <strong>{currentUser.email}</strong>. Once confirmed, your registration enters the owner approval queue.
            {verifyNote && <span className="block mt-1 font-medium">{verifyNote}</span>}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={handleRefreshVerify} className="px-3.5 py-1.5 rounded-full bg-[#184B3C] text-white text-xs font-bold hover:bg-[#10241E] inline-flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              <span>I verified my email</span>
            </button>
            <button onClick={handleResend} className="px-3.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#F59E0B]/45 text-xs font-bold hover:bg-[#F59E0B]/15">
              Resend link
            </button>
          </div>
        </div>
      )}

      {emailVerified && !isApprovedMember && (
        <div className={`rounded-2xl p-4 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
          approvalStatus === 'rejected'
            ? 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#991B1B]'
            : 'bg-[#F3F0EA] border-[#184B3C]/30 text-[#16201B]'
        }`}>
          <div className="flex items-start gap-2.5">
            {approvalStatus === 'rejected' ? (
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#991B1B]" />
            ) : (
              <Clock className="w-5 h-5 shrink-0 mt-0.5 text-[#184B3C]" />
            )}
            <span>
              {approvalStatus === 'rejected' ? (
                <>Your registration was not approved for members-only catalog access. Message us if you think this is a mistake.</>
              ) : (
                <><strong>Registration Pending Owner Approval:</strong> Your account is verified and awaiting manual approval from Peptides Nepal before products and photos unlock.</>
              )}
            </span>
          </div>
          <a
            href={WHATSAPP_HELP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#184B3C] text-white text-xs font-bold hover:bg-[#10241E]"
          >
            Message on WhatsApp
          </a>
        </div>
      )}
      
      {/* Page Header */}
      <div className="border-b border-[#E2DDD3] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#4A5750]">
            Member Portal
          </span>
          <h1 className="text-3xl font-black text-[#16201B] tracking-tight mt-1">
            My Account &amp; Access Status
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {isApprovedMember && (
            <button
              onClick={() => navigateTo('shop')}
              className="px-3.5 py-1.5 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs font-bold hover:bg-[#10241E]"
            >
              Open Members Directory →
            </button>
          )}
          <button
            onClick={logout}
            className="px-3.5 py-1.5 rounded-full bg-[#EF4444]/12 text-[#991B1B] border border-[#EF4444]/35 text-xs font-bold hover:bg-[#EF4444]/15 flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Profile & Track Widget */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* User Profile Card */}
          <div className="bg-[#FFFFFF] rounded-3xl p-6 border border-[#E2DDD3] shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#184B3C] text-[#FFFFFF] flex items-center justify-center font-black text-xl">
                {currentUser?.name.charAt(0)}
              </div>
              <div>
                <h2 className="font-bold text-base text-[#16201B]">{currentUser?.name}</h2>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <span className="inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#184B3C]">
                    {currentUser?.role === 'admin' ? 'Administrator' : 'Member'}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                    isApprovedMember
                      ? 'bg-[#10B981]/15 text-[#184B3C]'
                      : approvalStatus === 'rejected'
                      ? 'bg-[#EF4444]/15 text-[#991B1B]'
                      : 'bg-[#F59E0B]/15 text-[#92400E]'
                  }`}>
                    {isApprovedMember && <ShieldCheck className="w-3 h-3" />}
                    {isApprovedMember
                      ? 'Approved'
                      : !emailVerified
                      ? 'Verify Email'
                      : approvalStatus === 'rejected'
                      ? 'Not Approved'
                      : 'Pending Approval'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#4A5750] pt-3 border-t border-[#EAE6DD]">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#4A5750]" />
                <span>{currentUser?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#4A5750]" />
                <span>{currentUser?.phone || 'Not provided yet'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#4A5750]" />
                <span>{[currentUser?.address, currentUser?.city].filter(Boolean).join(', ') || 'Not provided yet'}</span>
              </div>
            </div>
          </div>

          {/* Instant Order Tracker */}
          <div className="bg-[#F3F0EA] rounded-3xl p-6 border border-[#E2DDD3] space-y-4">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-[#16201B]" />
              <h2 className="font-bold text-sm text-[#16201B]">Track an Order</h2>
            </div>
            <p className="text-xs text-[#4A5750]">
              Enter your PN order number or courier tracking code:
            </p>

            <form onSubmit={handleTrack} className="space-y-2">
              <input
                type="text"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                placeholder="e.g. DEL-PN-12345678"
                className="w-full p-2.5 bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl text-xs font-mono font-bold text-[#16201B] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#184B3C] text-[#FFFFFF] text-xs font-bold hover:bg-[#10241E] transition-colors"
              >
                Track Status
              </button>
            </form>

            {trackError && (
              <p className="text-xs text-[#991B1B] font-medium">{trackError}</p>
            )}

            {trackedOrder && (
              <div className="bg-[#FFFFFF] p-3.5 rounded-xl border border-[#E2DDD3] text-xs space-y-1.5 animate-in fade-in">
                <div className="flex justify-between font-bold text-[#16201B]">
                  <span>{trackedOrder.orderNumber}</span>
                  <span className="capitalize text-[#184B3C]">{trackedOrder.orderStatus}</span>
                </div>
                <p className="text-[#6E7B74]">Tracking: {trackedOrder.trackingNumber}</p>
                <p className="text-[#6E7B74]">Total: रू {trackedOrder.totalNpr.toLocaleString()}</p>
              </div>
            )}
          </div>

        </div>

        {/* Right Orders List */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#16201B]">
              Recent Orders ({userOrders.length})
            </h2>
            <button
              onClick={() => navigateTo('shop')}
              className="text-xs font-bold text-[#16201B] hover:underline"
            >
              Order More Peptides →
            </button>
          </div>

          {userOrders.length === 0 ? (
            <div className="bg-[#FFFFFF] rounded-3xl p-12 text-center border border-[#E2DDD3] space-y-3">
              <Package className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="font-bold text-sm text-[#16201B]">No orders placed yet</p>
              <button
                onClick={() => navigateTo('shop')}
                className="px-5 py-2.5 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs font-bold"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {userOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-[#FFFFFF] rounded-3xl p-6 border border-[#E2DDD3] shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAE6DD] pb-3">
                    <div>
                      <span className="text-base font-black font-mono text-[#16201B]">
                        {order.orderNumber}
                      </span>
                      <p className="text-xs text-[#6E7B74] mt-0.5">
                        Placed on {new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                        order.orderStatus === 'delivered'
                          ? 'bg-[#10B981]/15 text-[#184B3C]'
                          : order.orderStatus === 'shipped'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-[#F59E0B]/15 text-[#B45309]'
                      }`}>
                        {order.orderStatus}
                      </span>
                      <span className="text-xs font-mono font-semibold text-[#6E7B74] bg-[#FAF8F4] px-2 py-0.5 rounded">
                        {order.trackingNumber}
                      </span>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="divide-y divide-gray-50 text-xs">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="py-2 flex justify-between">
                        <span className="font-medium text-[#16201B]">
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="font-bold text-[#4A5750]">
                          रू {(item.totalNpr ?? Math.round(item.totalInr * 1.6)).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Order Footer */}
                  <div className="border-t border-[#EAE6DD] pt-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[#6E7B74]">Total Paid: </span>
                      <strong className="text-sm font-bold text-[#16201B]">
                        रू {order.totalNpr.toLocaleString()}
                      </strong>
                      <span className="ml-2 text-[#6E7B74] uppercase">({order.paymentMethod})</span>
                    </div>

                    <button
                      onClick={() => navigateTo('order-confirmation', { order })}
                      className="text-xs font-bold text-[#16201B] hover:underline"
                    >
                      View Receipt Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
