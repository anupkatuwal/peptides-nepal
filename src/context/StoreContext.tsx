import React, { createContext, useContext, useState, useEffect } from 'react';
import { db, auth, ADMIN_EMAIL } from '../firebase';
import { FESTIVE_OFFER, isFestiveOfferActive } from '../lib/festiveOffer';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile as updateAuthProfile,
  User as FirebaseUser
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';

// Firestore rejects fields set to undefined, which silently dropped orders with no
// delivery notes. Copy through JSON to remove them.
const clean = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const toIsoString = (value: unknown): string => {
  if (typeof value === 'string' && value.trim()) return value;
  if (value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
};
import { 
  Product, 
  CartItem, 
  Order, 
  OrderStatus, 
  PaymentStatus, 
  BatchCOA, 
  GuideItem, 
  QuizQuestion, 
  User, 
  ContactMessage,
  ApprovalStatus,
  MemberRegistration
} from '../types';
import { getBrandImage, withProductPhoto } from '../assets/productImages';
import { makeOrderNumber, isOrderNumber } from '../lib/orderNumber';
import { applyCatalogueFixes, resolveProductSlug } from '../data/catalogueFixes';
import { DELIVERY_WINDOW, SHIPPING_INR, toNpr } from '../lib/storePolicy';
import { isDirectoryOnlyProduct } from '../lib/directoryConfig';
import { trackPageView, trackSessionReferral } from '../lib/analytics';
import { selectDailyQuizQuestions } from '../lib/dailyQuiz';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_COAS, 
  INITIAL_GUIDES, 
  INITIAL_QUIZ, 
  INITIAL_ORDERS
} from '../data/initialData';

// Delivery details a customer saves with their account (prefills checkout).
export type CustomerProfile = Pick<User, 'name' | 'phone' | 'address' | 'city' | 'district'>;

const profileKey = (uid: string) => `pn_profile_${uid}`;

// Firebase error codes -> messages a customer can act on.
export const authErrorMessage = (e: unknown): string => {
  const code = (e as { code?: string })?.code || '';
  switch (code) {
    case 'auth/email-already-in-use': return 'An account with this email already exists. Sign in instead.';
    case 'auth/invalid-email': return 'That email address is not valid.';
    case 'auth/weak-password': return 'Use a password with at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Wrong email or password.';
    case 'auth/too-many-requests': return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request': return 'Sign-in window was closed before finishing.';
    case 'auth/popup-blocked': return 'Your browser blocked the sign-in window. Allow pop-ups and try again.';
    case 'auth/network-request-failed': return 'No connection. Check your internet and try again.';
    case 'auth/operation-not-allowed': return 'This sign-in method is not switched on yet. Use Google, or message us on WhatsApp.';
    case 'auth/unauthorized-domain': return 'Sign-in is not set up for this web address yet. Message us on WhatsApp.';
    default: return 'Something went wrong. Please try again.';
  }
};

interface StoreContextType {
  products: Product[];
  updateProduct: (product: Product) => void;
  /** Admin: overwrite the Firestore catalogue with the one shipped in the code. */
  publishCatalogue: () => Promise<{ written: number; failed: number }>;
  addProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  
  cart: CartItem[];
  addToCart: (product: Product, vialMg: number, quantity?: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartDeliveryFee: number;
  cartDiscount: number;
  cartTotal: number;
  cartSubtotalInr: number;
  cartDeliveryFeeInr: number;
  cartDiscountInr: number;
  cartTotalInr: number;
  cartSubtotalNpr: number;
  cartTotalNpr: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  couponCode: string;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  
  orders: Order[];
  placeOrder: (orderData: {
    customerName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    district: string;
    deliveryNotes?: string;
    paymentMethod: Order['paymentMethod'];
    transactionRef?: string;
    orderNumber?: string;
  }) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updatePaymentStatus: (orderId: string, status: PaymentStatus, txnRef?: string) => void;
  getOrderById: (orderId: string) => Order | undefined;
  getOrderByNumber: (orderNumber: string) => Order | undefined;
  
  coas: BatchCOA[];
  getCOAByBatch: (batchNumber: string) => BatchCOA | undefined;
  
  guides: GuideItem[];
  quizQuestions: QuizQuestion[];
  
  currentUser: User | null;
  // False until Firebase has said whether someone is signed in.
  authReady: boolean;
  // Email/password accounts must confirm their address before registration enters the approval queue.
  emailVerified: boolean;
  approvalStatus: ApprovalStatus | null;
  approvalLoading: boolean;
  // True only when the owner (admin) or an owner-approved verified member is signed in.
  isApprovedMember: boolean;
  registeredUsers: MemberRegistration[];
  approveUser: (uid: string, note?: string) => Promise<void>;
  rejectUser: (uid: string, note?: string) => Promise<void>;
  setPendingUser: (uid: string) => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  signUpWithEmail: (data: { name: string; email: string; password: string; phone: string }) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  saveProfile: (profile: Partial<CustomerProfile>) => Promise<void>;
  // The signed-in customer's orders from Firestore (any device).
  customerOrders: Order[];
  logout: () => void;
  switchUserRole: (role: 'customer' | 'admin') => void;
  // True only when the shop owner is signed in with Google (checked again by Firestore rules).
  isAdmin: boolean;
  adminSignIn: () => Promise<boolean>;
  adminSignOut: () => Promise<void>;
  
  messages: ContactMessage[];
  sendMessage: (msg: { name: string; email: string; phone: string; subject: string; message: string }) => void;
  markMessageRead: (id: string) => void;
  
  currentView: string;
  selectedProductSlug: string | null;
  selectedGuideId: string | null;
  selectedBatch: string | null;
  lastOrder: Order | null;
  navigateTo: (view: string, params?: { slug?: string; id?: string; batch?: string; order?: Order; category?: string; query?: string }) => void;

  // UI/UX state: side-by-side comparison (up to 3 items), Quick View modal, delivery zone, and catalog handoff
  compareSlugs: string[];
  toggleCompare: (slug: string) => { added: boolean; limitReached?: boolean };
  removeFromCompare: (slug: string) => void;
  clearCompare: () => void;
  isCompareOpen: boolean;
  setIsCompareOpen: (open: boolean) => void;
  quickViewSlug: string | null;
  setQuickViewSlug: (slug: string | null) => void;
  deliveryZone: 'kathmandu-valley' | 'outside-valley';
  setDeliveryZone: (zone: 'kathmandu-valley' | 'outside-valley') => void;
  initialShopCategory: string;
  setInitialShopCategory: (category: string) => void;
  initialShopQuery: string;
  setInitialShopQuery: (query: string) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Products are strictly hidden (empty) until the visitor is an owner-approved
  // verified member or the store admin. Firestore rules enforce the same gate.
  const [products, setProducts] = useState<Product[]>([]);

  // Cart (never retains prescription medications, peptides, or directory-only entries)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('pn_cart_v3');
      const parsed: CartItem[] = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item) => item?.product && !isDirectoryOnlyProduct(item.product))
        : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [flatDiscountInr, setFlatDiscountInr] = useState<number>(0);
  // When set, the percent discount only applies to cart items in this category.
  const [discountCategory, setDiscountCategory] = useState<string | null>(null);

  // Orders
  // Orders placed in this browser. Older versions seeded two demo orders here;
  // drop them so "Track an order" can never show a fake order.
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('pn_orders_v3');
      const parsed: Order[] = saved ? JSON.parse(saved) : [];
      const demoIds = new Set(INITIAL_ORDERS.map(o => o.id));
      return Array.isArray(parsed) ? parsed.filter(o => !demoIds.has(o.id)) : [];
    } catch {
      return [];
    }
  });

  // COAs
  const [coas] = useState<BatchCOA[]>(INITIAL_COAS);
  // Guides & Quiz
  const [guides] = useState<GuideItem[]>(INITIAL_GUIDES);
  const [quizQuestions] = useState<QuizQuestion[]>(() => selectDailyQuizQuestions(INITIAL_QUIZ, new Date(), 5));

  // User Auth: customers and the admin both sign in with Firebase Auth.
  // Nobody is signed in until Firebase says so; there is no demo account.
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus | null>(null);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<MemberRegistration[]>([]);

  // Shop admin: signed in with Google as ADMIN_EMAIL. Firestore rules enforce the same check.
  const [isAdmin, setIsAdmin] = useState(false);

  // Only the owner (admin) or a verified, owner-approved member can see products/photos.
  const isApprovedMember = isAdmin || (Boolean(firebaseUser) && emailVerified && approvalStatus === 'approved');

  // Side-by-side comparison state (up to 3 products), Quick View modal, and Delivery Zone preference.
  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('pn_compare_v1') || '[]');
      return Array.isArray(saved) ? saved.slice(0, 3) : [];
    } catch {
      return [];
    }
  });
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [quickViewSlug, setQuickViewSlug] = useState<string | null>(null);
  const [deliveryZone, setDeliveryZoneState] = useState<'kathmandu-valley' | 'outside-valley'>(() => {
    try {
      const saved = localStorage.getItem('pn_delivery_zone_v1');
      return saved === 'outside-valley' ? 'outside-valley' : 'kathmandu-valley';
    } catch {
      return 'kathmandu-valley';
    }
  });
  const [initialShopCategory, setInitialShopCategory] = useState<string>('all');
  const [initialShopQuery, setInitialShopQuery] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem('pn_compare_v1', JSON.stringify(compareSlugs));
    } catch {
      // ignore
    }
  }, [compareSlugs]);

  const setDeliveryZone = (zone: 'kathmandu-valley' | 'outside-valley') => {
    setDeliveryZoneState(zone);
    try {
      localStorage.setItem('pn_delivery_zone_v1', zone);
    } catch {
      // ignore
    }
  };

  const toggleCompare = (slug: string): { added: boolean; limitReached?: boolean } => {
    if (!isApprovedMember) return { added: false };
    if (compareSlugs.includes(slug)) {
      setCompareSlugs(prev => prev.filter(s => s !== slug));
      return { added: false };
    }
    if (compareSlugs.length >= 3) {
      return { added: false, limitReached: true };
    }
    setCompareSlugs(prev => [...prev, slug]);
    return { added: true };
  };

  const removeFromCompare = (slug: string) => {
    setCompareSlugs(prev => prev.filter(s => s !== slug));
  };

  const clearCompare = () => {
    setCompareSlugs([]);
    setIsCompareOpen(false);
  };

  const readLocalProfile = (uid: string): Partial<CustomerProfile> => {
    try {
      return JSON.parse(localStorage.getItem(profileKey(uid)) || '{}');
    } catch {
      return {};
    }
  };

  const toUser = (
    fbUser: FirebaseUser,
    profile: Partial<CustomerProfile>,
    admin: boolean,
    status?: ApprovalStatus
  ): User => ({
    id: admin ? 'user-admin' : fbUser.uid,
    name: profile.name || fbUser.displayName || (fbUser.email || '').split('@')[0] || 'Member',
    email: fbUser.email || '',
    phone: profile.phone || '',
    role: admin ? 'admin' : 'customer',
    approvalStatus: admin ? 'approved' : status,
    address: profile.address,
    city: profile.city,
    district: profile.district
  });

  useEffect(() => {
    // Clear what older versions of the site saved (including the old demo account).
    try { localStorage.removeItem('pn_user'); } catch { /* ignore */ }
    try {
      return onAuthStateChanged(auth, (fbUser) => {
        if (!fbUser) {
          setFirebaseUser(null);
          setIsAdmin(false);
          setEmailVerified(false);
          setApprovalStatus(null);
          setApprovalLoading(false);
          setCurrentUser(null);
          setRegisteredUsers([]);
          setAuthReady(true);
          return;
        }
        const ok = fbUser.emailVerified && (fbUser.email || '').toLowerCase() === ADMIN_EMAIL;
        const local = readLocalProfile(fbUser.uid);
        setFirebaseUser(fbUser);
        setIsAdmin(ok);
        setEmailVerified(fbUser.emailVerified);
        if (ok) {
          setApprovalStatus('approved');
          setApprovalLoading(false);
        } else if (!fbUser.emailVerified) {
          setApprovalStatus(null);
          setApprovalLoading(false);
        } else {
          setApprovalLoading(true);
        }
        setCurrentUser(toUser(fbUser, local, ok, ok ? 'approved' : undefined));
        setAuthReady(true);
      });
    } catch (e) {
      console.warn('Could not start sign-in listener:', e);
      setAuthReady(true);
      return undefined;
    }
  }, []);

  // Listen to the signed-in verified user's /users/{uid} record in real time.
  // If this is their first verified sign-in, create the registration doc with
  // approvalStatus: 'pending' so the owner sees it in the Admin Dashboard.
  useEffect(() => {
    if (!firebaseUser) return;
    if (isAdmin) {
      setApprovalStatus('approved');
      setApprovalLoading(false);
      return;
    }
    if (!emailVerified || !firebaseUser.email) {
      setApprovalStatus(null);
      setApprovalLoading(false);
      return;
    }

    let createdOnce = false;
    setApprovalLoading(true);
    const userRef = doc(db, 'users', firebaseUser.uid);

    const unsubscribe = onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists()) {
          if (!createdOnce) {
            createdOnce = true;
            const local = readLocalProfile(firebaseUser.uid);
            const registrationPayload: Record<string, unknown> = {
              name: (local.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Member').trim().slice(0, 120),
              email: (firebaseUser.email || '').trim().slice(0, 254),
              phone: (local.phone || '').trim().slice(0, 120),
              approvalStatus: 'pending',
              createdAt: serverTimestamp(),
            };
            if (local.address) registrationPayload.address = local.address.trim().slice(0, 300);
            if (local.city) registrationPayload.city = local.city.trim().slice(0, 120);
            if (local.district) registrationPayload.district = local.district.trim().slice(0, 120);
            setDoc(userRef, registrationPayload).catch((err) => {
              createdOnce = false;
              console.warn('Registration record create note:', err.message);
              setApprovalStatus('pending');
              setApprovalLoading(false);
            });
          }
          return;
        }
        const data = snap.data() as Partial<CustomerProfile & { approvalStatus?: ApprovalStatus }>;
        const status: ApprovalStatus =
          data.approvalStatus === 'approved' || data.approvalStatus === 'rejected'
            ? data.approvalStatus
            : 'pending';
        setApprovalStatus(status);
        setApprovalLoading(false);
        const mergedProfile: Partial<CustomerProfile> = {
          ...readLocalProfile(firebaseUser.uid),
          name: data.name,
          phone: data.phone,
          address: data.address,
          city: data.city,
          district: data.district,
        };
        setCurrentUser(toUser(firebaseUser, mergedProfile, false, status));
      },
      (err) => {
        console.warn('Approval status sync note:', err.message);
        setApprovalStatus('pending');
        setApprovalLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firebaseUser, isAdmin, emailVerified]);

  // A signed-in verified customer sees only their own orders (bound by userId).
  useEffect(() => {
    if (!firebaseUser || isAdmin || !emailVerified) {
      setCustomerOrders([]);
      return;
    }
    try {
      const q = query(collection(db, 'orders'), where('userId', '==', firebaseUser.uid));
      return onSnapshot(q, (snapshot) => {
        const mine: Order[] = [];
        snapshot.forEach(d => {
          const data = d.data() as Order & { createdAt?: unknown };
          if (data && data.id) mine.push({ ...data, createdAt: toIsoString(data.createdAt) });
        });
        setCustomerOrders(mine);
      }, (err) => console.warn('My orders sync note:', err.message));
    } catch (e) {
      console.warn('Could not load my orders:', e);
      return undefined;
    }
  }, [firebaseUser, isAdmin, emailVerified]);

  // Contact Messages
  const [messages, setMessages] = useState<ContactMessage[]>(() => {
    const saved = localStorage.getItem('pn_messages');
    return saved ? JSON.parse(saved) : [];
  });

  // Navigation
  const [currentView, setCurrentView] = useState<string>('home');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('pn_cart_v3', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('pn_orders_v3', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('pn_messages', JSON.stringify(messages));
  }, [messages]);

  // Live product catalogue: ONLY loaded for the admin or owner-approved verified members.
  useEffect(() => {
    if (!authReady || !isApprovedMember) {
      setProducts([]);
      setQuickViewSlug(null);
      setIsCompareOpen(false);
      setIsCartOpen(false);
      return;
    }

    const dress = (p: Product) => withProductPhoto({
      ...p,
      image: (!p.image || p.image.includes('unsplash'))
        ? getBrandImage(p.brand, p.name, p.category)
        : p.image
    });
    const buildCatalogue = (remoteProducts: Product[] = []) => {
      const remoteById = new Map(remoteProducts.map(p => [p.id, p]));
      const fromBuild = applyCatalogueFixes(INITIAL_PRODUCTS).map(p => {
        const remote = remoteById.get(p.id);
        remoteById.delete(p.id);
        return dress(remote
          ? { ...p, inStock: remote.inStock, stockCount: remote.stockCount }
          : p);
      });
      const dashboardOnly = applyCatalogueFixes([...remoteById.values()]).map(dress);
      return [...fromBuild, ...dashboardOnly];
    };

    let unsubscribeProducts: (() => void) | undefined;
    try {
      unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
        const remoteProducts: Product[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Product;
          if (data && data.id) remoteProducts.push(data);
        });
        setProducts(buildCatalogue(remoteProducts));
      }, (err) => {
        console.warn('Products Firestore sync note:', err.message);
        // Only fall back to local catalogue for confirmed admin/approved member.
        if (isApprovedMember) setProducts(buildCatalogue([]));
      });
    } catch (e) {
      console.warn('Could not initialize products listener:', e);
      if (isApprovedMember) setProducts(buildCatalogue([]));
    }
    return () => { if (unsubscribeProducts) unsubscribeProducts(); };
  }, [authReady, isApprovedMember]);

  // Orders, messages, and member registration records hold personal details, so only the admin loads them.
  useEffect(() => {
    if (!isAdmin) return;
    const unsubs: Array<() => void> = [];
    try {
      unsubs.push(onSnapshot(collection(db, 'users'), (snapshot) => {
        const members: MemberRegistration[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          const status: ApprovalStatus =
            data.approvalStatus === 'approved' || data.approvalStatus === 'rejected'
              ? data.approvalStatus
              : 'pending';
          members.push({
            uid: docSnap.id,
            name: typeof data.name === 'string' && data.name ? data.name : 'Unnamed Member',
            email: typeof data.email === 'string' ? data.email : '',
            phone: typeof data.phone === 'string' ? data.phone : '',
            approvalStatus: status,
            createdAt: toIsoString(data.createdAt),
            approvedAt: typeof data.approvedAt === 'string' ? data.approvedAt : undefined,
            approvedBy: typeof data.approvedBy === 'string' ? data.approvedBy : undefined,
            reviewNote: typeof data.reviewNote === 'string' ? data.reviewNote : undefined,
            address: typeof data.address === 'string' ? data.address : undefined,
            city: typeof data.city === 'string' ? data.city : undefined,
            district: typeof data.district === 'string' ? data.district : undefined,
          });
        });
        const orderRank: Record<ApprovalStatus, number> = { pending: 0, approved: 1, rejected: 2 };
        members.sort((a, b) => {
          const rankDiff = orderRank[a.approvalStatus] - orderRank[b.approvalStatus];
          if (rankDiff !== 0) return rankDiff;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        setRegisteredUsers(members);
      }, (err) => console.warn('Users Firestore sync note:', err.message)));

      unsubs.push(onSnapshot(collection(db, 'orders'), (snapshot) => {
        const remoteOrders: Order[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Order & { createdAt?: unknown };
          if (data && data.id) remoteOrders.push({ ...data, createdAt: toIsoString(data.createdAt) });
        });
        remoteOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setOrders(remoteOrders);
      }, (err) => console.warn('Orders Firestore sync note:', err.message)));

      unsubs.push(onSnapshot(collection(db, 'messages'), (snapshot) => {
        const remoteMsgs: ContactMessage[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as ContactMessage & { createdAt?: unknown };
          if (data && data.id) remoteMsgs.push({ ...data, createdAt: toIsoString(data.createdAt) });
        });
        remoteMsgs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setMessages(remoteMsgs);
      }, (err) => console.warn('Messages Firestore sync note:', err.message)));

      // First run: publish the starter catalogue if the cloud copy is empty (admin only).
      getDocs(collection(db, 'products')).then(snap => {
        if (snap.empty) {
          INITIAL_PRODUCTS.forEach(p => {
            setDoc(doc(db, 'products', p.id), clean(p)).catch(() => undefined);
          });
        }
      }).catch(() => undefined);
    } catch (e) {
      console.warn('Could not initialize admin listeners:', e);
    }
    return () => unsubs.forEach(u => u());
  }, [isAdmin]);

  const adminSignIn = async (): Promise<boolean> => {
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const u = result.user;
      const ok = u.emailVerified && (u.email || '').toLowerCase() === ADMIN_EMAIL;
      if (!ok) await signOut(auth);
      return ok;
    } catch (e) {
      console.warn('Admin sign-in failed:', e);
      return false;
    }
  };

  const adminSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Admin sign-out failed:', e);
    }
  };

  // Deep links: /shop/, /locations/, /products/<slug>/ (the crawlable pages built by
  // scripts/build-learn.mjs & scripts/build-products.mjs) and #view hashes for everything else.
  useEffect(() => {
    trackSessionReferral();
    const handleRoute = (e?: Event) => {
      const product = window.location.pathname.match(/^\/products\/([^/]+)\/?$/);
      if (product) {
        navigateTo('product-detail', { slug: decodeURIComponent(product[1]) });
        return;
      }
      if (/^\/locations\/?$/.test(window.location.pathname)) {
        navigateTo('locations');
        return;
      }
      if (/^\/shop\/?$/.test(window.location.pathname)) {
        navigateTo('shop');
        return;
      }
      const rawHash = window.location.hash.replace('#', '');
      const hash = rawHash.split('?')[0];
      // Privacy and terms are static pages (readable without JavaScript); keep old #links working.
      if (hash === 'privacy' || hash === 'support') {
        window.location.replace(hash === 'privacy' ? '/privacy/' : '/terms/');
        return;
      }
      if (!hash) {
        // Back button to the plain home URL.
        if (e?.type === 'popstate') navigateTo('home');
        return;
      }
      if (hash.startsWith('product/')) {
        const slug = hash.replace('product/', '');
        navigateTo('product-detail', { slug });
      } else if (hash.startsWith('guide/')) {
        const id = hash.replace('guide/', '');
        navigateTo('guide-detail', { id });
      } else if (hash.startsWith('batch/')) {
        const batch = hash.replace('batch/', '');
        navigateTo('lab-results', { batch });
      } else if (['shop', 'locations', 'guides', 'lab-results', 'calculator', 'quiz', 'cart', 'checkout', 'account', 'admin', 'contact'].includes(hash)) {
        navigateTo(hash);
      }
    };

    handleRoute();
    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('popstate', handleRoute);
    return () => {
      window.removeEventListener('hashchange', handleRoute);
      window.removeEventListener('popstate', handleRoute);
    };
  }, []);

  const navigateTo = (view: string, params?: { slug?: string; id?: string; batch?: string; order?: Order; category?: string; query?: string }) => {
    if (params?.slug) params = { ...params, slug: resolveProductSlug(params.slug) };
    setCurrentView(view);
    if (params?.slug) setSelectedProductSlug(params.slug);
    if (params?.id) setSelectedGuideId(params.id);
    if (params?.batch) setSelectedBatch(params.batch);
    if (params?.order) setLastOrder(params.order);
    if (typeof params?.category === 'string') setInitialShopCategory(params.category);
    if (typeof params?.query === 'string') setInitialShopQuery(params.query);

    try {
      const onRoot = window.location.pathname === '/';
      if (view === 'product-detail' && params?.slug) {
        const path = `/products/${params.slug}/`;
        if (window.location.pathname !== path || window.location.hash) history.pushState(null, '', path);
        trackPageView(path);
      } else if (view === 'locations') {
        const target = `/locations/${window.location.search || ''}${window.location.hash || ''}`;
        if (window.location.pathname !== '/locations/') history.pushState(null, '', target);
        trackPageView('/locations/');
      } else if (view === 'shop') {
        const queryParam = typeof params?.query === 'string' && params.query.trim()
          ? `?q=${encodeURIComponent(params.query.trim())}`
          : (params?.query === '' ? '' : window.location.search || '');
        const target = `/shop/${queryParam}`;
        if (window.location.pathname + window.location.search !== target || window.location.hash) {
          history.pushState(null, '', target);
        }
        trackPageView('/shop/');
      } else if (!onRoot) {
        const target = view !== 'home' ? `/#${view}` : '/';
        history.pushState(null, '', target);
        trackPageView(target);
      } else if (view !== 'home') {
        window.location.hash = view;
        trackPageView(`/#${view}`);
      } else if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
        trackPageView('/');
      }
    } catch {
      // safe fallback
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Firestore's products collection is what every visitor actually sees: the
  // snapshot listener above replaces the code catalogue with it whenever it has
  // any documents. INITIAL_PRODUCTS only seeds an empty collection, so edits to
  // the code catalogue (new prices, new listings, new photos) stay invisible
  // until they are pushed up. This does that push, admin only.
  const publishCatalogue = async (): Promise<{ written: number; failed: number }> => {
    if (!isAdmin) return { written: 0, failed: 0 };
    const source = applyCatalogueFixes(INITIAL_PRODUCTS).map(withProductPhoto);
    let written = 0;
    let failed = 0;
    for (const product of source) {
      try {
        await setDoc(doc(db, 'products', product.id), clean(product));
        written += 1;
      } catch (e) {
        failed += 1;
        console.warn('Catalogue publish failed for', product.id, e);
      }
    }
    return { written, failed };
  };

  // Product management
  const updateProduct = (updated: Product) => {
    setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
    try {
      setDoc(doc(db, 'products', updated.id), clean(updated)).catch(err => console.warn('Product sync error:', err));
    } catch (e) {
      console.warn('Product sync error:', e);
    }
  };

  const addProduct = (newProduct: Product) => {
    setProducts(prev => [newProduct, ...prev]);
    try {
      setDoc(doc(db, 'products', newProduct.id), clean(newProduct)).catch(err => console.warn('Product sync error:', err));
    } catch (e) {
      console.warn('Product sync error:', e);
    }
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    try {
      deleteDoc(doc(db, 'products', id)).catch(err => console.warn('Product delete error:', err));
    } catch (e) {
      console.warn('Product delete error:', e);
    }
  };

  // Cart operations (strictly blocked for prescription medications, peptides, and directory-only entries)
  const addToCart = (product: Product, vialMg: number, quantity: number = 1) => {
    if (isDirectoryOnlyProduct(product) || product.priceOnRequest) return;
    const selectedOption = product.vialOptions.find(o => o.mg === vialMg) || product.vialOptions[0];
    const unitPriceInr = selectedOption ? selectedOption.priceInr : product.priceInr;
    const unitPriceNpr = selectedOption?.priceNpr || (product.priceNpr || Math.round(unitPriceInr * 1.6));
    const cartItemId = `${product.id}-${vialMg}`;

    setCart(prev => {
      const existing = prev.find(item => item.id === cartItemId);
      if (existing) {
        return prev.map(item => 
          item.id === cartItemId 
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        return [
          ...prev,
          {
            id: cartItemId,
            productId: product.id,
            product,
            selectedVialMg: vialMg,
            unitPriceInr,
            unitPriceNpr,
            quantity
          }
        ];
      }
    });

    setIsCartOpen(true);
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => prev.filter(item => item.id !== cartItemId));
  };

  const updateCartQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart(prev => prev.map(item => item.id === cartItemId ? { ...item, quantity } : item));
  };

  const clearCart = () => {
    setCart([]);
    setCouponCode('');
    setDiscountPercent(0);
    setFlatDiscountInr(0);
    setDiscountCategory(null);
  };

  const applyCoupon = (code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (cleaned === FESTIVE_OFFER.code) {
      if (!isFestiveOfferActive()) {
        return { success: false, message: 'The Dashain–Tihar offer has ended.' };
      }
      if (!cart.some(item => item.product.category === FESTIVE_OFFER.category)) {
        return { success: false, message: 'DASHAIN10 works on HGH / Somatropin products only. Add one to your cart first.' };
      }
      setCouponCode(FESTIVE_OFFER.code);
      setDiscountPercent(FESTIVE_OFFER.percent);
      setFlatDiscountInr(0);
      setDiscountCategory(FESTIVE_OFFER.category);
      return { success: true, message: '10% Dashain–Tihar discount applied to your HGH / Somatropin items!' };
    }
    if (cleaned === 'NEPAL10') {
      setCouponCode('NEPAL10');
      setDiscountPercent(10);
      setFlatDiscountInr(0);
      setDiscountCategory(null);
      return { success: true, message: '10% partner discount applied to your order!' };
    }
    if (cleaned === 'DELHI500' || cleaned === 'FIRSTORDER') {
      setCouponCode(cleaned);
      setDiscountPercent(0);
      setFlatDiscountInr(500);
      setDiscountCategory(null);
      return { success: true, message: 'रू 800 flat partner discount applied!' };
    }
    return { success: false, message: 'Invalid promo code. Try NEPAL10 or DELHI500.' };
  };

  const removeCoupon = () => {
    setCouponCode('');
    setDiscountPercent(0);
    setFlatDiscountInr(0);
    setDiscountCategory(null);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  // Pricing in INR (Primary & Fixed)
  const cartSubtotalInr = cart.reduce((sum, item) => sum + (item.unitPriceInr * item.quantity), 0);
  // Cross-border shipping + handling, flat per order, from the Delhi and Mumbai partner companies.
  // The amount lives in src/lib/storePolicy.ts so the cart, checkout and shop all quote the same figure.
  const cartDeliveryFeeInr = cartSubtotalInr === 0 ? 0 : SHIPPING_INR;
  
  // A category-limited code (DASHAIN10) only discounts matching items, and stops
  // counting once the offer window closes, even if it was applied earlier.
  const discountableSubtotalInr = discountCategory
    ? (couponCode === FESTIVE_OFFER.code && !isFestiveOfferActive()
        ? 0
        : cart
            .filter(item => item.product.category === discountCategory)
            .reduce((sum, item) => sum + (item.unitPriceInr * item.quantity), 0))
    : cartSubtotalInr;
  const percentDiscountAmountInr = Math.round((discountableSubtotalInr * discountPercent) / 100);
  const cartDiscountInr = percentDiscountAmountInr + flatDiscountInr;
  const cartTotalInr = Math.max(0, cartSubtotalInr + cartDeliveryFeeInr - cartDiscountInr);

  // Aliases for compatibility
  const cartSubtotal = cartSubtotalInr;
  const cartDeliveryFee = cartDeliveryFeeInr;
  const cartDiscount = cartDiscountInr;
  const cartTotal = cartTotalInr;

  // NPR Conversions (Fixed 1.60 peg rate)
  const cartSubtotalNpr = Math.round(cartSubtotalInr * 1.6);
  const cartTotalNpr = Math.round(cartTotalInr * 1.6);

  // Orders
  const placeOrder = (orderData: {
    customerName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    district: string;
    deliveryNotes?: string;
    paymentMethod: Order['paymentMethod'];
    transactionRef?: string;
    orderNumber?: string;
  }): Order => {
    // Checkout passes the number it already showed on the payment card, so the number
    // the customer writes in the eSewa / Khalti remarks matches the saved order.
    const orderNumber = orderData.orderNumber && isOrderNumber(orderData.orderNumber)
      ? orderData.orderNumber
      : makeOrderNumber();
    const trackingNumber = `DEL-NP-${orderData.city.substring(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const orderItems = cart.slice(0, 10).map(item => ({
      productId: item.productId,
      productName: `${item.product.name} (${item.selectedVialMg}mg)`,
      vialMg: item.selectedVialMg,
      unitPriceInr: item.unitPriceInr,
      unitPriceNpr: item.unitPriceNpr || Math.round(item.unitPriceInr * 1.6),
      quantity: item.quantity,
      totalInr: item.unitPriceInr * item.quantity,
      totalNpr: (item.unitPriceNpr || Math.round(item.unitPriceInr * 1.6)) * item.quantity
    }));

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      userId: auth.currentUser?.uid,
      orderNumber,
      customerName: orderData.customerName,
      email: auth.currentUser?.email || orderData.email,
      phone: orderData.phone,
      address: orderData.address,
      city: orderData.city,
      district: orderData.district,
      deliveryNotes: orderData.deliveryNotes,
      items: orderItems,
      subtotalInr: cartSubtotalInr,
      deliveryFeeInr: cartDeliveryFeeInr,
      discountInr: cartDiscountInr,
      totalInr: cartTotalInr,
      subtotalNpr: cartSubtotalNpr,
      deliveryFeeNpr: toNpr(cartDeliveryFeeInr),
      discountNpr: Math.round(cartDiscountInr * 1.6),
      totalNpr: cartTotalNpr,
      currency: 'INR',
      deliveryTimeline: `${DELIVERY_WINDOW} (Transit from Delhi and Mumbai partner companies)`,
      paymentMethod: orderData.paymentMethod,
      // Every order starts unpaid. The admin marks it verified after checking the payment arrived.
      paymentStatus: 'pending',
      orderStatus: 'pending',
      transactionRef: orderData.transactionRef?.trim() || undefined,
      trackingNumber,
      createdAt: new Date().toISOString()
    };

    setOrders(prev => [newOrder, ...prev]);
    setLastOrder(newOrder);
    clearCart();

    // Persist to Firebase Firestore for multi-device live sync (authenticated verified users only).
    if (auth.currentUser && auth.currentUser.emailVerified && newOrder.userId) {
      try {
        const firestorePayload = {
          ...clean(newOrder),
          createdAt: serverTimestamp(),
        };
        setDoc(doc(db, 'orders', newOrder.id), firestorePayload).catch(err => {
          console.warn('Firestore order sync warning:', err.message);
        });
      } catch (e) {
        console.warn('Firestore order sync error:', e);
      }
    }

    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, orderStatus: status } : o));
    try {
      updateDoc(doc(db, 'orders', orderId), { orderStatus: status }).catch(err => {
        console.warn('Firestore order status sync warning:', err.message);
      });
    } catch (e) {
      console.warn('Firestore order status sync error:', e);
    }
  };

  const updatePaymentStatus = (orderId: string, status: PaymentStatus, txnRef?: string) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { 
      ...o, 
      paymentStatus: status,
      ...(txnRef ? { transactionRef: txnRef } : {})
    } : o));
    try {
      updateDoc(doc(db, 'orders', orderId), { 
        paymentStatus: status,
        ...(txnRef ? { transactionRef: txnRef } : {})
      }).catch(err => {
        console.warn('Firestore payment status sync warning:', err.message);
      });
    } catch (e) {
      console.warn('Firestore payment status sync error:', e);
    }
  };

  const getOrderById = (orderId: string) => orders.find(o => o.id === orderId);
  const getOrderByNumber = (orderNumber: string) => 
    orders.find(o => o.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase());

  const getCOAByBatch = (batchNumber: string) => 
    coas.find(c => c.batchNumber.toLowerCase() === batchNumber.trim().toLowerCase());

  // Auth
  // Customer accounts. Admin rights come only from the Google account in ADMIN_EMAIL,
  // checked again by Firestore rules; nothing here can grant them.
  // These throw on failure; show the message with authErrorMessage().
  const saveProfile = async (profile: Partial<CustomerProfile>) => {
    const fbUser = auth.currentUser;
    if (!fbUser) return;
    const fields: Partial<CustomerProfile> = {};
    (['name', 'phone', 'address', 'city', 'district'] as const).forEach(k => {
      const v = profile[k];
      if (typeof v === 'string') fields[k] = v.trim().slice(0, k === 'address' ? 300 : 120);
    });
    try {
      const prev = JSON.parse(localStorage.getItem(profileKey(fbUser.uid)) || '{}');
      localStorage.setItem(profileKey(fbUser.uid), JSON.stringify({ ...prev, ...fields }));
    } catch {
      // ignore
    }
    setCurrentUser(prev => prev ? { ...prev, ...fields } : prev);
    // Only update Firestore once the verified user's /users/{uid} registration document exists.
    if (!fbUser.emailVerified || Object.keys(fields).length === 0) return;
    try {
      const userRef = doc(db, 'users', fbUser.uid);
      const existing = await getDoc(userRef);
      if (existing.exists()) {
        await updateDoc(userRef, fields);
      }
    } catch (e) {
      console.warn('Profile save note:', (e as Error).message);
    }
  };

  const refreshAuthUser = async (): Promise<boolean> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return false;
    try {
      await fbUser.reload();
      const verified = Boolean(auth.currentUser?.emailVerified);
      if (verified && auth.currentUser) {
        await auth.currentUser.getIdToken(true);
      }
      setEmailVerified(verified);
      const ok = verified && (auth.currentUser?.email || '').toLowerCase() === ADMIN_EMAIL;
      setIsAdmin(ok);
      if (ok) {
        setApprovalStatus('approved');
        setApprovalLoading(false);
      }
      return verified;
    } catch (e) {
      console.warn('Auth refresh note:', (e as Error).message);
      return Boolean(fbUser.emailVerified);
    }
  };

  const updateMemberApproval = async (uid: string, status: ApprovalStatus, note?: string) => {
    if (!isAdmin) return;
    const payload = {
      approvalStatus: status,
      approvedAt: new Date().toISOString(),
      approvedBy: ADMIN_EMAIL,
      reviewNote: (note || '').trim().slice(0, 500),
    };
    setRegisteredUsers(prev =>
      prev.map(u => (u.uid === uid ? { ...u, ...payload } : u))
    );
    await updateDoc(doc(db, 'users', uid), payload);
  };

  const approveUser = async (uid: string, note?: string) => {
    await updateMemberApproval(uid, 'approved', note);
  };

  const rejectUser = async (uid: string, note?: string) => {
    await updateMemberApproval(uid, 'rejected', note);
  };

  const setPendingUser = async (uid: string) => {
    await updateMemberApproval(uid, 'pending', '');
  };

  const signUpWithEmail = async ({ name, email, password, phone }: { name: string; email: string; password: string; phone: string }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateAuthProfile(cred.user, { displayName: name.trim() }).catch(() => undefined);
    await saveProfile({ name, phone });
    await sendEmailVerification(cred.user).catch(e => console.warn('Verification email note:', e));
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, new GoogleAuthProvider());
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser);
  };

  const logout = () => {
    void adminSignOut();
  };

  // "Switch to Admin" opens Google sign-in; only the shop owner's account gets in.
  // "Sign out of admin" signs out completely.
  const switchUserRole = (role: 'customer' | 'admin') => {
    if (role === 'admin') {
      void adminSignIn().then(ok => { if (ok) navigateTo('admin'); });
      return;
    }
    void adminSignOut();
  };

  // Messages
  const sendMessage = (msg: { name: string; email: string; phone: string; subject: string; message: string }) => {
    const newMsg: ContactMessage = {
      id: `msg-${Date.now()}`,
      name: msg.name.trim().slice(0, 120),
      email: msg.email.trim().slice(0, 254),
      phone: msg.phone.trim().slice(0, 30),
      subject: msg.subject.trim().slice(0, 150),
      message: msg.message.trim().slice(0, 4000),
      createdAt: new Date().toISOString(),
      isRead: false
    };
    setMessages(prev => [newMsg, ...prev]);

    // Persist to Firestore with server timestamp
    try {
      setDoc(doc(db, 'messages', newMsg.id), {
        ...clean(newMsg),
        createdAt: serverTimestamp(),
      }).catch(err => {
        console.warn('Firestore message sync note:', err.message);
      });
    } catch (e) {
      console.warn('Firestore message sync error:', e);
    }
  };

  const markMessageRead = (id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, isRead: true } : m));
    try {
      updateDoc(doc(db, 'messages', id), { isRead: true }).catch(err => {
        console.warn('Firestore mark read sync note:', err.message);
      });
    } catch (e) {
      console.warn('Firestore mark read error:', e);
    }
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        updateProduct,
        publishCatalogue,
        addProduct,
        deleteProduct,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        cartDeliveryFee,
        cartDiscount,
        cartTotal,
        cartSubtotalInr,
        cartDeliveryFeeInr,
        cartDiscountInr,
        cartTotalInr,
        cartSubtotalNpr,
        cartTotalNpr,
        isCartOpen,
        setIsCartOpen,
        couponCode,
        applyCoupon,
        removeCoupon,
        orders,
        placeOrder,
        updateOrderStatus,
        updatePaymentStatus,
        getOrderById,
        getOrderByNumber,
        coas,
        getCOAByBatch,
        guides,
        quizQuestions,
        currentUser,
        authReady,
        emailVerified,
        approvalStatus,
        approvalLoading,
        isApprovedMember,
        registeredUsers,
        approveUser,
        rejectUser,
        setPendingUser,
        refreshAuthUser,
        signUpWithEmail,
        signInWithEmail,
        signInWithGoogle,
        resetPassword,
        resendVerification,
        saveProfile,
        customerOrders,
        logout,
        switchUserRole,
        isAdmin,
        adminSignIn,
        adminSignOut,
        messages,
        sendMessage,
        markMessageRead,
        currentView,
        selectedProductSlug,
        selectedGuideId,
        selectedBatch,
        lastOrder,
        navigateTo,
        compareSlugs,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        isCompareOpen,
        setIsCompareOpen,
        quickViewSlug,
        setQuickViewSlug,
        deliveryZone,
        setDeliveryZone,
        initialShopCategory,
        setInitialShopCategory,
        initialShopQuery,
        setInitialShopQuery
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
