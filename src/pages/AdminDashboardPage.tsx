import React, { useState } from 'react';
import { DELIVERY_WINDOW } from '../lib/storePolicy';
import { useStore } from '../context/StoreContext';
import { Product, Order, OrderStatus, PaymentStatus } from '../types';
import { BRAND_IMAGES } from '../assets/productImages';
import { 
  SlidersHorizontal, 
  Package, 
  DollarSign, 
  Users, 
  TrendingUp, 
  Plus, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Mail,
  ShieldCheck,
  Search,
  Filter,
  Download,
  MessageSquare,
  ExternalLink
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const { 
    products, 
    orders, 
    messages, 
    updateProduct, 
    publishCatalogue,
    addProduct, 
    deleteProduct, 
    updateOrderStatus, 
    updatePaymentStatus, 
    markMessageRead,
    navigateTo,
    isAdmin,
    adminSignIn,
    adminSignOut
  } = useStore();

  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'messages'>('orders');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newProductModalOpen, setNewProductModalOpen] = useState(false);
  const [publishState, setPublishState] = useState<'idle' | 'working' | string>('idle');

  // Visitors see the Firestore catalogue, not the one in the code, so new
  // prices and new listings only go live once they are pushed up.
  const handlePublishCatalogue = async () => {
    if (publishState === 'working') return;
    if (!window.confirm(
      `Overwrite the live catalogue with the ${products.length} products in this build?\n\n` +
      'Prices, photos and details of every listing are replaced by the versions in the code. ' +
      'Stock counts you have edited here will be replaced too.'
    )) return;
    setPublishState('working');
    const { written, failed } = await publishCatalogue();
    setPublishState(failed ? `${written} published, ${failed} failed` : `${written} products published`);
    setTimeout(() => setPublishState('idle'), 6000);
  };

  // Form state for creating product
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('Denik');
  const [newPrice, setNewPrice] = useState(6200);
  const [newStock, setNewStock] = useState(25);
  const [newPurity, setNewPurity] = useState(99.6);
  const [newBatch, setNewBatch] = useState('DEL-DNK-');
  const [newCategory, setNewCategory] = useState<'recovery' | 'metabolic' | 'longevity' | 'supplies'>('recovery');
  const [newMg, setNewMg] = useState(5);
  const [newImage, setNewImage] = useState(BRAND_IMAGES.denik);
  const [newDesc, setNewDesc] = useState('');

  // Admin access: Google sign-in as the shop owner. Firestore rules check the same
  // account on the server, so hiding this page is not what protects the data.
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');

  const handleUnlockAdmin = async () => {
    setSigningIn(true);
    setSignInError('');
    const ok = await adminSignIn();
    setSigningIn(false);
    if (!ok) setSignInError('This Google account is not the store administrator.');
  };

  const handleLockAdmin = () => {
    void adminSignOut();
  };

  // Metrics
  const totalRevenueInr = orders
    .filter(o => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + (o.totalInr || Math.round(o.totalNpr / 1.6)), 0);

  const totalRevenueNpr = Math.round(totalRevenueInr * 1.6);

  const pendingOrdersCount = orders.filter(o => o.orderStatus === 'processing' || o.orderStatus === 'pending').length;
  const unreadMessagesCount = messages.filter(m => !m.isRead).length;

  const filteredOrders = orders.filter(o => {
    if (orderFilter === 'all') return true;
    return o.orderStatus === orderFilter;
  });

  // Feature 2: Export Orders to CSV / Excel for accounting & courier slips
  const exportOrdersCSV = () => {
    const headers = [
      'Order Number',
      'Date',
      'Customer Name',
      'Email',
      'Phone',
      'Address',
      'City',
      'District',
      'Items',
      'Total INR',
      'Total NPR',
      'Payment Method',
      'Payment Status',
      'Delivery Status',
      'Tracking Number',
      'Transaction Ref'
    ];

    const rows = orders.map(o => [
      `"${o.orderNumber}"`,
      `"${new Date(o.createdAt).toLocaleDateString()}"`,
      `"${o.customerName.replace(/"/g, '""')}"`,
      `"${o.email}"`,
      `"${o.phone}"`,
      `"${(o.address || '').replace(/"/g, '""')}"`,
      `"${o.city || ''}"`,
      `"${o.district || ''}"`,
      `"${o.items.map(i => `${i.productName} (x${i.quantity})`).join('; ').replace(/"/g, '""')}"`,
      o.totalInr || Math.round(o.totalNpr / 1.6),
      o.totalNpr,
      `"${o.paymentMethod}"`,
      `"${o.paymentStatus}"`,
      `"${o.orderStatus}"`,
      `"${o.trackingNumber || ''}"`,
      `"${o.transactionRef || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `peptides_nepal_orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveProductEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const updated = {
      ...editingProduct,
      priceNpr: Math.round(editingProduct.priceInr * 1.6)
    };
    updateProduct(updated);
    setEditingProduct(null);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = newName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const priceInr = Number(newPrice);
    const newProd: Product = {
      id: `prod-${slug}-${Date.now().toString().slice(-4)}`,
      slug,
      name: newName,
      brand: newBrand || 'Denik',
      format: 'Lyophilized Vial & Box',
      scientificName: `${newName} Laboratory Reagent`,
      category: newCategory,
      categoryLabel: newCategory.toUpperCase(),
      priceInr,
      priceNpr: Math.round(priceInr * 1.6),
      vialOptions: [{ mg: Number(newMg), label: `${newMg}mg Lyophilized Vial`, priceInr, priceNpr: Math.round(priceInr * 1.6) }],
      defaultVialMg: Number(newMg),
      inStock: true,
      stockCount: Number(newStock),
      purityPercent: Number(newPurity),
      batchNumber: newBatch,
      deliveryTimeline: DELIVERY_WINDOW,
      sourcePartner: 'Delhi & Mumbai Peptides Partner Companies',
      shortDesc: newDesc || `${newBrand} ${newName} analytical grade research peptide.`,
      description: newDesc || `${newBrand} authentic laboratory packaging with one-time verification security code. Sourced directly from Delhi and Mumbai partners network for Nepal delivery.`,
      highlights: [
        `${newBrand} authentic packaging & batch trace`,
        '≥99.5% HPLC certified analytical purity',
        'One-time scratch verification code on box',
        '10 to 14 days delivery across Nepal'
      ],
      reconstitutionWaterMl: 2.0,
      storageInstructions: 'Store refrigerated at 2°C–8°C.',
      reconstitutionInstructions: 'Mix gently with sterile Bacteriostatic Water.',
      dosageExample: 'Research only',
      rating: 5.0,
      reviewsCount: 1,
      image: newImage || BRAND_IMAGES.denik
    };

    addProduct(newProd);
    setNewProductModalOpen(false);
    setNewName('');
    setNewDesc('');
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="bg-[#111815] rounded-3xl p-8 border border-[#273831] shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#F59E0B]/15 text-[#FBBF24] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B4C7BE]">
              Store Manager Access
            </span>
            <h1 className="text-2xl font-black text-[#F2F7F4] tracking-tight">
              Admin Authentication
            </h1>
            <p className="text-xs text-[#B4C7BE]">
              Sign in with the store owner's Google account to view customer orders and manage store inventory.
            </p>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              onClick={handleUnlockAdmin}
              disabled={signingIn}
              className="w-full py-3.5 rounded-2xl bg-[#0E2A23] hover:bg-[#12352C] text-white text-xs font-bold transition-all shadow-sm disabled:opacity-60"
            >
              {signingIn ? 'Signing in…' : 'Sign in with Google'}
            </button>
            {signInError && (
              <p className="text-xs text-[#FCA5A5] font-medium">{signInError}</p>
            )}
          </div>

          <div className="pt-2 border-t border-[#1C2823]">
            <button
              type="button"
              onClick={() => navigateTo('shop')}
              className="text-xs text-[#B4C7BE] hover:text-[#F2F7F4] font-bold"
            >
              ← Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Admin Title */}
      <div className="border-b border-[#273831] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#FDE68A] text-xs font-bold">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Peptides Nepal Administration Console</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 text-[#34D399] text-xs font-bold border border-[#34D399]/45">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>Live Firestore Cloud Sync Active</span>
            </div>
          </div>
          <h1 className="text-3xl font-black text-[#F2F7F4] tracking-tight mt-1">
            Store &amp; Inventory Management
          </h1>
          <p className="text-xs text-[#B4C7BE] mt-0.5">
            Customer orders and product catalog inventory synchronize instantly in real-time across all devices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleLockAdmin}
            className="px-3.5 py-2 rounded-full bg-[#EF4444]/12 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5] hover:bg-[#EF4444]/15"
            title="Sign out of the admin console"
          >
            Sign Out
          </button>
          <button
            onClick={() => navigateTo('shop')}
            className="px-4 py-2 rounded-full bg-[#111815] border border-[#395147] text-xs font-bold text-[#F2F7F4] hover:bg-[#090D0B]"
          >
            View Live Storefront →
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111815] p-5 rounded-2xl border border-[#273831] shadow-xs space-y-1">
          <span className="text-xs text-[#B4C7BE] font-medium flex items-center justify-between">
            <span>Total Sales Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </span>
          <strong className="text-2xl font-black text-[#F2F7F4] block">
            रू {totalRevenueNpr.toLocaleString()}
          </strong>
          <span className="text-[11px] text-[#34D399] font-semibold">Across all Nepal regions</span>
        </div>

        <div className="bg-[#111815] p-5 rounded-2xl border border-[#273831] shadow-xs space-y-1">
          <span className="text-xs text-[#B4C7BE] font-medium flex items-center justify-between">
            <span>Total Orders</span>
            <Package className="w-4 h-4 text-blue-600" />
          </span>
          <strong className="text-2xl font-black text-[#F2F7F4] block">
            {orders.length}
          </strong>
          <span className="text-[11px] text-[#F59E0B] font-semibold">{pendingOrdersCount} pending dispatch</span>
        </div>

        <div className="bg-[#111815] p-5 rounded-2xl border border-[#273831] shadow-xs space-y-1">
          <span className="text-xs text-[#B4C7BE] font-medium flex items-center justify-between">
            <span>Active Catalog Items</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </span>
          <strong className="text-2xl font-black text-[#F2F7F4] block">
            {products.length}
          </strong>
          <span className="text-[11px] text-[#849D92] font-medium">All HPLC batch linked</span>
        </div>

        <div className="bg-[#111815] p-5 rounded-2xl border border-[#273831] shadow-xs space-y-1">
          <span className="text-xs text-[#B4C7BE] font-medium flex items-center justify-between">
            <span>Customer Inquiries</span>
            <Mail className="w-4 h-4 text-amber-600" />
          </span>
          <strong className="text-2xl font-black text-[#F2F7F4] block">
            {messages.length}
          </strong>
          <span className="text-[11px] text-[#F59E0B] font-semibold">{unreadMessagesCount} unread</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#273831] gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'orders'
              ? 'border-[#34D399] text-[#F2F7F4] bg-[#111815] rounded-t-xl'
              : 'border-transparent text-[#B4C7BE] hover:text-[#F2F7F4]'
          }`}
        >
          Customer Orders ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'products'
              ? 'border-[#34D399] text-[#F2F7F4] bg-[#111815] rounded-t-xl'
              : 'border-transparent text-[#B4C7BE] hover:text-[#F2F7F4]'
          }`}
        >
          Product &amp; Pricing Inventory ({products.length})
        </button>

        <button
          onClick={() => setActiveTab('messages')}
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'messages'
              ? 'border-[#34D399] text-[#F2F7F4] bg-[#111815] rounded-t-xl'
              : 'border-transparent text-[#B4C7BE] hover:text-[#F2F7F4]'
          }`}
        >
          Inquiries &amp; Messages ({messages.length})
        </button>
      </div>

      {/* ── TAB 1: ORDERS MANAGEMENT ── */}
      {activeTab === 'orders' && (
        <div className="bg-[#111815] rounded-3xl border border-[#273831] overflow-hidden shadow-xs space-y-4 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#F2F7F4]">Customer Orders</h2>
              <p className="text-xs text-[#B4C7BE]">Real-time synchronized with Google Firebase Firestore.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Feature 2: Export Orders to CSV / Excel */}
              <button
                onClick={exportOrdersCSV}
                className="px-3.5 py-1.5 rounded-lg bg-[#10B981]/12 text-[#34D399] border border-[#34D399]/45 font-bold hover:bg-[#10B981]/15 flex items-center gap-1.5 text-xs transition-colors shrink-0 shadow-xs"
                title="Download all customer orders as CSV/Excel for accounting and courier dispatch"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV (Excel)</span>
              </button>

              {/* Filter buttons */}
              <div className="flex gap-1 overflow-x-auto text-xs">
                {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderFilter(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize transition-colors ${
                      orderFilter === st
                        ? 'bg-[#34D399] text-[#04150F]'
                        : 'bg-[#090D0B] text-[#F2F7F4] hover:bg-[#16201C]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#273831] text-[#B4C7BE] bg-[#0D1310]">
                  <th className="p-3 font-bold">Order #</th>
                  <th className="p-3 font-bold">Customer</th>
                  <th className="p-3 font-bold">Destination</th>
                  <th className="p-3 font-bold">Items</th>
                  <th className="p-3 font-bold">Total</th>
                  <th className="p-3 font-bold">Payment</th>
                  <th className="p-3 font-bold">Delivery Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2823]">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#0D1310] transition-colors">
                    <td className="p-3 font-mono font-bold text-[#F2F7F4]">
                      {o.orderNumber}
                      <span className="block text-[10px] text-[#849D92] font-normal">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="p-3">
                      <strong className="block text-[#F2F7F4]">{o.customerName}</strong>
                      <span className="text-[#849D92] font-mono text-[11px]">{o.phone}</span>
                    </td>
                    <td className="p-3">
                      <p className="text-[#B4C7BE] max-w-xs truncate">{o.address}</p>
                      <span className="text-[10px] text-[#849D92] font-bold">{o.city}, {o.district}</span>
                    </td>
                    <td className="p-3">
                      <span className="font-medium text-[#F2F7F4]">{o.items.length} items</span>
                      <p className="text-[10px] text-[#849D92] truncate max-w-xs">
                        {o.items.map(i => i.productName).join(', ')}
                      </p>
                    </td>
                    <td className="p-3 font-bold text-[#F2F7F4] whitespace-nowrap">
                      रू {o.totalNpr.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        o.paymentStatus === 'verified'
                          ? 'bg-[#10B981]/15 text-[#34D399]'
                          : 'bg-[#F59E0B]/15 text-[#FBBF24]'
                      }`}>
                        {o.paymentMethod} ({o.paymentStatus})
                      </span>
                      {o.transactionRef && (
                        <span className="block font-mono text-[9px] text-[#849D92] mt-0.5">
                          {o.transactionRef}
                        </span>
                      )}
                      {/* Payments are confirmed by hand: check the money arrived and the total is right first. */}
                      <select
                        value={o.paymentStatus}
                        onChange={(e) => updatePaymentStatus(o.id, e.target.value as PaymentStatus)}
                        className="mt-1 px-2 py-0.5 text-[10px] font-bold rounded-lg border border-[#273831] bg-[#111815] text-[#F2F7F4]"
                        aria-label="Payment status"
                      >
                        <option value="pending">Payment pending</option>
                        <option value="verified">Payment verified</option>
                        <option value="failed">Payment failed</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <select
                        value={o.orderStatus}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="px-2 py-1 text-[11px] font-bold rounded-lg border border-[#273831] bg-[#090D0B] text-[#F2F7F4]"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <a
                        href={`https://wa.me/977${o.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                          `Namaste ${o.customerName}! 🔬 Peptides Nepal here regarding your Order #${o.orderNumber}.\nStatus: ${o.orderStatus.toUpperCase()}.\nItems: ${o.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}.\nTotal: रू ${o.totalNpr.toLocaleString()}.\nTracking Code: ${o.trackingNumber || 'Pending dispatch'}.\nDelivery address: ${o.address}, ${o.city}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366]/20 text-[#1EBE5D] hover:bg-[#25D366] hover:text-white border border-[#25D366]/40 font-bold text-[11px] transition-colors"
                        title="Chat with customer on WhatsApp"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 2: PRODUCT MANAGEMENT ── */}
      {activeTab === 'products' && (
        <div className="bg-[#111815] rounded-3xl border border-[#273831] p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-[#1C2823] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#F2F7F4]">Catalog Inventory</h2>
              <p className="text-xs text-[#B4C7BE]">Edit prices in NPR, update live stock count, and manage HPLC batch numbers.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePublishCatalogue}
                disabled={publishState === 'working'}
                title="Replace the live Firestore catalogue with the products in this build"
                className="px-4 py-2 rounded-xl border border-[#CBD5CF] text-[#0E2A23] text-xs font-bold hover:bg-[#F2F5F3] disabled:opacity-60 shadow-xs"
              >
                {publishState === 'working'
                  ? 'Publishing\u2026'
                  : publishState === 'idle'
                    ? 'Publish catalogue from build'
                    : publishState}
              </button>
              <button
                onClick={() => setNewProductModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#34D399] text-[#04150F] text-xs font-bold hover:bg-[#10241E] flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Peptide</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#4B635A] bg-[#F2F5F3] border border-[#CBD5CF] rounded-xl p-3 leading-relaxed">
            <strong>What customers see is the live catalogue below, not the code.</strong> When a new
            price, listing or photo is released in a build, press <em>Publish catalogue from build</em>
            once to push it up. Until then the shop keeps showing the old figures.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#273831] text-[#B4C7BE] bg-[#0D1310]">
                  <th className="p-3 font-bold">Peptide Name</th>
                  <th className="p-3 font-bold">Category</th>
                  <th className="p-3 font-bold">Price (NPR)</th>
                  <th className="p-3 font-bold">Stock</th>
                  <th className="p-3 font-bold">HPLC Purity</th>
                  <th className="p-3 font-bold">Batch Code</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2823]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#0D1310]">
                    <td className="p-3 font-bold text-[#F2F7F4]">
                      {p.name}
                      <span className="block text-[10px] text-[#849D92] font-normal">{p.scientificName}</span>
                    </td>
                    <td className="p-3 uppercase text-[10px] font-bold text-[#B4C7BE]">
                      {p.category}
                    </td>
                    <td className="p-3 font-bold text-[#F2F7F4]">
                      रू {(p.priceNpr ?? Math.round(p.priceInr * 1.6)).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        p.stockCount > 10 ? 'bg-[#10B981]/15 text-[#34D399]' : 'bg-[#EF4444]/15 text-[#FCA5A5]'
                      }`}>
                        {p.stockCount} units
                      </span>
                    </td>
                    <td className="p-3 font-bold text-[#34D399]">
                      {p.purityPercent}%
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[#B4C7BE]">
                      {p.batchNumber}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingProduct(p)}
                          className="p-1 text-[#849D92] hover:text-[#F2F7F4] hover:bg-[#1C2823] rounded"
                          title="Edit Product"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          className="p-1 text-[#849D92] hover:text-[#FCA5A5] hover:bg-[#EF4444]/12 rounded"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 3: CUSTOMER INQUIRIES ── */}
      {activeTab === 'messages' && (
        <div className="bg-[#111815] rounded-3xl border border-[#273831] p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#F2F7F4] border-b border-[#1C2823] pb-3">
            Inquiries Received via Contact Form
          </h2>

          <div className="space-y-3">
            {messages.map((m) => (
              <div 
                key={m.id} 
                className={`p-4 rounded-2xl border transition-colors space-y-2 ${
                  m.isRead ? 'bg-[#111815] border-[#273831]' : 'bg-[#F59E0B]/10/40 border-[#F59E0B]/35'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-[#F2F7F4]">{m.name}</span>
                    <span className="text-[#849D92] ml-2">({m.email} · {m.phone})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#849D92]">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </span>
                    {!m.isRead && (
                      <button
                        onClick={() => markMessageRead(m.id)}
                        className="text-[11px] font-bold text-[#FBBF24] bg-[#F59E0B]/15 px-2 py-0.5 rounded-full hover:bg-amber-200"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                </div>

                <p className="font-bold text-xs text-[#F2F7F4]">{m.subject}</p>
                <p className="text-xs text-[#B4C7BE] leading-relaxed">{m.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 border border-[#273831] shadow-2xl">
            <h3 className="text-lg font-bold text-[#F2F7F4]">Edit Peptide Details</h3>

            <form onSubmit={handleSaveProductEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Product Name</label>
                  <input
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={editingProduct.brand}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Packaging Image URL</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, image: BRAND_IMAGES.denik })}
                    className="px-2 py-1 bg-[#090D0B] hover:bg-[#16201C] rounded-lg border border-[#273831] text-[10px] font-bold"
                  >
                    Denik
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, image: BRAND_IMAGES.enhancedPharma })}
                    className="px-2 py-1 bg-[#090D0B] hover:bg-[#16201C] rounded-lg border border-[#273831] text-[10px] font-bold"
                  >
                    Enhanced Pharma
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, image: BRAND_IMAGES.goldBond })}
                    className="px-2 py-1 bg-[#090D0B] hover:bg-[#16201C] rounded-lg border border-[#273831] text-[10px] font-bold"
                  >
                    Gold Bond Rado
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, image: BRAND_IMAGES.ghrpKit })}
                    className="px-2 py-1 bg-[#090D0B] hover:bg-[#16201C] rounded-lg border border-[#273831] text-[10px] font-bold"
                  >
                    GHRP 10-Kit
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, image: BRAND_IMAGES.peptideSciences })}
                    className="px-2 py-1 bg-[#090D0B] hover:bg-[#16201C] rounded-lg border border-[#273831] text-[10px] font-bold"
                  >
                    Peptide Sciences
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, image: BRAND_IMAGES.supplies })}
                    className="px-2 py-1 bg-[#090D0B] hover:bg-[#16201C] rounded-lg border border-[#273831] text-[10px] font-bold"
                  >
                    Sterile Supplies
                  </button>
                </div>
                <input
                  type="text"
                  value={editingProduct.image}
                  onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                  className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl text-[11px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Price (NPR)</label>
                  <input
                    type="number"
                    value={editingProduct.priceNpr}
                    onChange={(e) => setEditingProduct({ ...editingProduct, priceNpr: Number(e.target.value) })}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Stock Count</label>
                  <input
                    type="number"
                    value={editingProduct.stockCount}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stockCount: Number(e.target.value) })}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">HPLC Purity (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editingProduct.purityPercent}
                    onChange={(e) => setEditingProduct({ ...editingProduct, purityPercent: Number(e.target.value) })}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Batch Code</label>
                  <input
                    type="text"
                    value={editingProduct.batchNumber}
                    onChange={(e) => setEditingProduct({ ...editingProduct, batchNumber: e.target.value })}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-mono font-bold"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-xl border border-[#395147] font-bold text-[#B4C7BE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#34D399] text-[#04150F] font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Product Modal */}
      {newProductModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#111815] rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 border border-[#273831] shadow-2xl">
            <h3 className="text-lg font-bold text-[#F2F7F4]">Add New Peptide Product</h3>

            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Peptide Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. BPC-157 or MOTS-c"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Brand Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Denik, Enhanced, Gold Bond"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[#F2F7F4]">Select Product Packaging Photo Preset</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  <button
                    type="button"
                    onClick={() => { setNewImage(BRAND_IMAGES.denik); setNewBrand('Denik'); }}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      newImage === BRAND_IMAGES.denik ? 'border-[#34D399] bg-[#16201C] font-bold' : 'border-[#273831] bg-[#111815]'
                    }`}
                  >
                    <img src={BRAND_IMAGES.denik} alt="Denik vial packaging" width={48} height={48} loading="lazy" decoding="async" className="w-12 h-12 object-cover mx-auto rounded-lg mb-1" />
                    <span className="block text-[10px]">Denik Vial</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setNewImage(BRAND_IMAGES.enhancedPharma); setNewBrand('Enhanced Pharma'); }}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      newImage === BRAND_IMAGES.enhancedPharma ? 'border-[#34D399] bg-[#16201C] font-bold' : 'border-[#273831] bg-[#111815]'
                    }`}
                  >
                    <img src={BRAND_IMAGES.enhancedPharma} alt="Enhanced Pharma box packaging" width={48} height={48} loading="lazy" decoding="async" className="w-12 h-12 object-cover mx-auto rounded-lg mb-1" />
                    <span className="block text-[10px]">Enhanced Box</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setNewImage(BRAND_IMAGES.goldBond); setNewBrand('Gold Bond'); }}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      newImage === BRAND_IMAGES.goldBond ? 'border-[#34D399] bg-[#16201C] font-bold' : 'border-[#273831] bg-[#111815]'
                    }`}
                  >
                    <img src={BRAND_IMAGES.goldBond} alt="Gold Bond Rado packaging" width={48} height={48} loading="lazy" decoding="async" className="w-12 h-12 object-cover mx-auto rounded-lg mb-1" />
                    <span className="block text-[10px]">Gold Bond Rado</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setNewImage(BRAND_IMAGES.ghrpKit); setNewBrand('Anabolic Monster'); }}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      newImage === BRAND_IMAGES.ghrpKit ? 'border-[#34D399] bg-[#16201C] font-bold' : 'border-[#273831] bg-[#111815]'
                    }`}
                  >
                    <img src={BRAND_IMAGES.ghrpKit} alt="GHRP complete kit packaging" width={48} height={48} loading="lazy" decoding="async" className="w-12 h-12 object-cover mx-auto rounded-lg mb-1" />
                    <span className="block text-[10px]">Complete Kit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setNewImage(BRAND_IMAGES.peptideSciences); setNewBrand('Peptide Sciences'); }}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      newImage === BRAND_IMAGES.peptideSciences ? 'border-[#34D399] bg-[#16201C] font-bold' : 'border-[#273831] bg-[#111815]'
                    }`}
                  >
                    <img src={BRAND_IMAGES.peptideSciences} alt="Peptide Sciences packaging" width={48} height={48} loading="lazy" decoding="async" className="w-12 h-12 object-cover mx-auto rounded-lg mb-1" />
                    <span className="block text-[10px]">Peptide Sciences</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setNewImage(BRAND_IMAGES.supplies); setNewBrand('Medical Supplies Tier'); }}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      newImage === BRAND_IMAGES.supplies ? 'border-[#34D399] bg-[#16201C] font-bold' : 'border-[#273831] bg-[#111815]'
                    }`}
                  >
                    <img src={BRAND_IMAGES.supplies} alt="Sterile supplies packaging" width={48} height={48} loading="lazy" decoding="async" className="w-12 h-12 object-cover mx-auto rounded-lg mb-1" />
                    <span className="block text-[10px]">Sterile Supplies</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Price (INR) *</label>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                  <span className="text-[10px] text-[#849D92] font-medium">~ रू {Math.round(newPrice * 1.6)} NPR</span>
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Vial Mg / IU</label>
                  <input
                    type="number"
                    value={newMg}
                    onChange={(e) => setNewMg(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                  >
                    <option value="recovery">Recovery &amp; Tissue</option>
                    <option value="metabolic">Metabolic &amp; GLP-1</option>
                    <option value="longevity">Longevity &amp; Skin</option>
                    <option value="supplies">Supplies &amp; Water</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Stock Count</label>
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Batch Code</label>
                  <input
                    type="text"
                    value={newBatch}
                    onChange={(e) => setNewBatch(e.target.value)}
                    className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl font-mono font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Brief Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Preclinical properties and summary..."
                  className="w-full p-2.5 bg-[#090D0B] border border-[#273831] rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#395147] font-bold text-[#B4C7BE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#34D399] text-[#04150F] font-bold"
                >
                  Create &amp; Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
