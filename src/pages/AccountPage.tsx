import React, { useState } from 'react';
import { useStore, authErrorMessage } from '../context/StoreContext';
import { AuthPanel } from '../components/AuthPanel';
import { Package, MapPin, Phone, Mail, LogOut } from 'lucide-react';
import { Order } from '../types';

export const AccountPage: React.FC = () => {
  const { currentUser, authReady, emailVerified, resendVerification, orders, customerOrders, logout, navigateTo } = useStore();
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
      setVerifyNote('Sent. Check your inbox and spam folder, then reload this page.');
    } catch (e) {
      setVerifyNote(authErrorMessage(e));
    }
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
    return <AuthPanel />;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">

      {!emailVerified && (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/35 rounded-2xl p-4 text-sm text-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            Please confirm your email. We sent a link to <strong>{currentUser.email}</strong>. Your past orders show here once it is confirmed.
            {verifyNote && <span className="block mt-1 font-medium">{verifyNote}</span>}
          </span>
          <button onClick={handleResend} className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#111815] border border-[#F59E0B]/45 text-xs font-bold hover:bg-[#F59E0B]/15">
            Resend link
          </button>
        </div>
      )}
      
      {/* Page Header */}
      <div className="border-b border-[#273831] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#B4C7BE]">
            Customer Portal
          </span>
          <h1 className="text-3xl font-black text-[#F2F7F4] tracking-tight mt-1">
            My Account &amp; Order History
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={logout}
            className="px-3.5 py-1.5 rounded-full bg-[#EF4444]/12 text-[#FCA5A5] border border-[#EF4444]/35 text-xs font-bold hover:bg-[#EF4444]/15 flex items-center gap-1"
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
          <div className="bg-[#111815] rounded-3xl p-6 border border-[#273831] shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#34D399] text-[#04150F] flex items-center justify-center font-black text-xl">
                {currentUser?.name.charAt(0)}
              </div>
              <div>
                <h2 className="font-bold text-base text-[#F2F7F4]">{currentUser?.name}</h2>
                <span className="inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#34D399]">
                  {currentUser?.role === 'admin' ? 'Administrator' : 'Customer'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#B4C7BE] pt-3 border-t border-[#1C2823]">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#B4C7BE]" />
                <span>{currentUser?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#B4C7BE]" />
                <span>{currentUser?.phone || 'Add your phone at checkout'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#B4C7BE]" />
                <span>{[currentUser?.address, currentUser?.city].filter(Boolean).join(', ') || 'Add your address at checkout'}</span>
              </div>
            </div>
          </div>

          {/* Instant Order Tracker */}
          <div className="bg-[#16201C] rounded-3xl p-6 border border-[#273831] space-y-4">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-[#F2F7F4]" />
              <h2 className="font-bold text-sm text-[#F2F7F4]">Track an Order</h2>
            </div>
            <p className="text-xs text-[#B4C7BE]">
              Enter your PN order number or courier tracking code:
            </p>

            <form onSubmit={handleTrack} className="space-y-2">
              <input
                type="text"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                placeholder="e.g. DEL-PN-12345678"
                className="w-full p-2.5 bg-[#111815] border border-[#273831] rounded-xl text-xs font-mono font-bold text-[#F2F7F4] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#34D399] text-[#04150F] text-xs font-bold hover:bg-[#10241E] transition-colors"
              >
                Track Status
              </button>
            </form>

            {trackError && (
              <p className="text-xs text-[#FCA5A5] font-medium">{trackError}</p>
            )}

            {trackedOrder && (
              <div className="bg-[#111815] p-3.5 rounded-xl border border-[#273831] text-xs space-y-1.5 animate-in fade-in">
                <div className="flex justify-between font-bold text-[#F2F7F4]">
                  <span>{trackedOrder.orderNumber}</span>
                  <span className="capitalize text-[#34D399]">{trackedOrder.orderStatus}</span>
                </div>
                <p className="text-[#849D92]">Tracking: {trackedOrder.trackingNumber}</p>
                <p className="text-[#849D92]">Total: रू {trackedOrder.totalNpr.toLocaleString()}</p>
              </div>
            )}
          </div>

        </div>

        {/* Right Orders List */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#F2F7F4]">
              Recent Orders ({userOrders.length})
            </h2>
            <button
              onClick={() => navigateTo('shop')}
              className="text-xs font-bold text-[#F2F7F4] hover:underline"
            >
              Order More Peptides →
            </button>
          </div>

          {userOrders.length === 0 ? (
            <div className="bg-[#111815] rounded-3xl p-12 text-center border border-[#273831] space-y-3">
              <Package className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="font-bold text-sm text-[#F2F7F4]">No orders placed yet</p>
              <button
                onClick={() => navigateTo('shop')}
                className="px-5 py-2.5 rounded-full bg-[#34D399] text-[#04150F] text-xs font-bold"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {userOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-[#111815] rounded-3xl p-6 border border-[#273831] shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1C2823] pb-3">
                    <div>
                      <span className="text-base font-black font-mono text-[#F2F7F4]">
                        {order.orderNumber}
                      </span>
                      <p className="text-xs text-[#849D92] mt-0.5">
                        Placed on {new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                        order.orderStatus === 'delivered'
                          ? 'bg-[#10B981]/15 text-[#34D399]'
                          : order.orderStatus === 'shipped'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-[#F59E0B]/15 text-[#FBBF24]'
                      }`}>
                        {order.orderStatus}
                      </span>
                      <span className="text-xs font-mono font-semibold text-[#849D92] bg-[#090D0B] px-2 py-0.5 rounded">
                        {order.trackingNumber}
                      </span>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="divide-y divide-gray-50 text-xs">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="py-2 flex justify-between">
                        <span className="font-medium text-[#F2F7F4]">
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="font-bold text-[#B4C7BE]">
                          रू {(item.totalNpr ?? Math.round(item.totalInr * 1.6)).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Order Footer */}
                  <div className="border-t border-[#1C2823] pt-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[#849D92]">Total Paid: </span>
                      <strong className="text-sm font-bold text-[#F2F7F4]">
                        रू {order.totalNpr.toLocaleString()}
                      </strong>
                      <span className="ml-2 text-[#849D92] uppercase">({order.paymentMethod})</span>
                    </div>

                    <button
                      onClick={() => navigateTo('order-confirmation', { order })}
                      className="text-xs font-bold text-[#F2F7F4] hover:underline"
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
