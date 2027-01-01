import React, { useState } from 'react';
import { useStore, authErrorMessage } from '../context/StoreContext';
import { AuthPanel } from './AuthPanel';
import { AskUsNote, WHATSAPP_HELP_URL } from './AskUsNote';
import {
  Lock,
  Clock,
  ShieldAlert,
  MailCheck,
  RefreshCw,
  LogOut,
  MessageCircle,
  MessageSquare,
  CheckCircle2,
} from 'lucide-react';

interface MemberApprovalGateProps {
  title?: string;
  subtitle?: string;
}

/**
 * Full-page registration & owner-approval gate shown whenever a visitor who is
 * not an approved member (or the site owner) tries to open product listings or
 * product photos. Zero product names, prices, or photos are rendered here.
 */
export const MemberApprovalGate: React.FC<MemberApprovalGateProps> = ({
  title = 'Members-Only Directory & Product Catalog',
  subtitle = 'All product listings, photos, and catalog details are hidden from public visitors. Register on this website and wait for owner approval to unlock full access.',
}) => {
  const {
    currentUser,
    authReady,
    emailVerified,
    approvalStatus,
    approvalLoading,
    resendVerification,
    refreshAuthUser,
    logout,
    navigateTo,
  } = useStore();

  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleCheckVerification = async () => {
    setActionBusy(true);
    setFeedback('');
    try {
      const ok = await refreshAuthUser();
      if (!ok) {
        setFeedback('Email is not verified yet. Open the verification link in your inbox (or spam folder), then click this button again.');
      } else {
        setFeedback('Email verified! Your registration has been submitted for owner approval.');
      }
    } catch (e) {
      setFeedback(authErrorMessage(e));
    } finally {
      setActionBusy(false);
    }
  };

  const handleResend = async () => {
    setActionBusy(true);
    setFeedback('');
    try {
      await resendVerification();
      setFeedback('Verification link sent. Check your inbox and spam folder.');
    } catch (e) {
      setFeedback(authErrorMessage(e));
    } finally {
      setActionBusy(false);
    }
  };

  if (!authReady || approvalLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6" aria-busy="true" aria-label="Checking member access">
        <div className="h-8 w-64 rounded-xl skeleton mx-auto" />
        <div className="h-56 rounded-3xl skeleton" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#0A1F19] text-[#F2F7F4] p-6 sm:p-8 border border-[#184B3C] space-y-3 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#184B3C] text-[#34D399] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
          Owner-Approved Access Only
        </span>
        <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
          {title}
        </h1>
        <p className="text-sm text-[#C7D6CE] max-w-2xl mx-auto leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* State 1: Not Signed In → Register / Sign In */}
      {!currentUser && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#FFFFFF] rounded-3xl p-6 border border-[#E2DDD3] space-y-4">
            <h2 className="text-lg font-black text-[#16201B]">How access works</h2>
            <ol className="space-y-3 text-sm text-[#4A5750]">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#184B3C] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span><strong className="text-[#16201B]">Register on this website</strong> using your email &amp; phone number or Google account.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#184B3C] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span><strong className="text-[#16201B]">Confirm your email</strong> (automatic with Google Sign-In; email signups receive a one-click confirmation link).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#184B3C] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span><strong className="text-[#16201B]">Owner review &amp; approval:</strong> Once the Peptides Nepal owner approves your account, all listings and photos unlock automatically.</span>
              </li>
            </ol>
            <div className="pt-3 border-t border-[#EAE6DD] text-xs text-[#6E7B74]">
              Public educational guides (<a href="/guides/" className="text-[#184B3C] font-bold hover:underline">Peptide Guides</a>,{' '}
              <a href="/steroids/" className="text-[#184B3C] font-bold hover:underline">Steroid Safety</a>, and{' '}
              <a href="/locations/" className="text-[#184B3C] font-bold hover:underline">Nepal Locations Hub</a>) remain open to everyone.
            </div>
          </div>

          <div className="lg:col-span-7">
            <AuthPanel initialMode="signup" portalHeading="Step 1 · Website Registration" compact />
          </div>
        </div>
      )}

      {/* State 2: Signed In, Email Not Yet Verified */}
      {currentUser && !emailVerified && (
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border-2 border-[#F59E0B]/50 shadow-xs space-y-5 text-center max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#F59E0B]/15 text-[#B45309] flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#92400E] text-xs font-bold uppercase tracking-wider">
              Step 1 of 2 · Confirm Your Email
            </span>
            <h2 className="text-2xl font-black text-[#16201B]">
              Verify your email to submit your registration
            </h2>
            <p className="text-sm text-[#4A5750] leading-relaxed">
              We sent a confirmation link to <strong className="text-[#16201B]">{currentUser.email}</strong>. Click the link in your inbox (or spam folder) so your account enters the owner approval queue.
            </p>
          </div>

          {feedback && (
            <p className="text-xs font-semibold text-[#184B3C] bg-[#F3F0EA] border border-[#E2DDD3] rounded-xl px-4 py-2.5" role="status">
              {feedback}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleCheckVerification}
              className="px-5 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#10241E] text-white text-xs font-black inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${actionBusy ? 'animate-spin' : ''}`} />
              <span>I&rsquo;ve verified my email</span>
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleResend}
              className="px-4 py-2.5 rounded-xl bg-[#F3F0EA] hover:bg-[#EAE6DD] border border-[#E2DDD3] text-[#16201B] text-xs font-bold transition-colors disabled:opacity-60"
            >
              Resend verification email
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 rounded-xl text-[#991B1B] hover:bg-[#EF4444]/10 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* State 3: Signed In & Verified, Pending Owner Approval */}
      {currentUser && emailVerified && approvalStatus !== 'rejected' && (
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border-2 border-[#184B3C]/30 shadow-xs space-y-5 text-center max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#184B3C]/12 text-[#184B3C] flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#92400E] text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Registration Received · Pending Owner Approval</span>
            </span>
            <h2 className="text-2xl font-black text-[#16201B]">
              Waiting for approval from Peptides Nepal
            </h2>
            <p className="text-sm text-[#4A5750] leading-relaxed">
              You are signed in as <strong className="text-[#16201B]">{currentUser.name}</strong> ({currentUser.email}). Your registration is currently awaiting manual approval from the website owner. As soon as your account is approved, this page will unlock automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={WHATSAPP_HELP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#10241E] text-white text-xs font-black inline-flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Message Owner on WhatsApp for Faster Approval</span>
            </a>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="px-4 py-2.5 rounded-xl bg-[#F3F0EA] hover:bg-[#EAE6DD] border border-[#E2DDD3] text-[#16201B] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message on Website</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 rounded-xl text-[#991B1B] hover:bg-[#EF4444]/10 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* State 4: Rejected */}
      {currentUser && emailVerified && approvalStatus === 'rejected' && (
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border-2 border-[#EF4444]/35 shadow-xs space-y-5 text-center max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#EF4444]/12 text-[#991B1B] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EF4444]/15 text-[#991B1B] text-xs font-bold uppercase tracking-wider">
              Access Not Approved
            </span>
            <h2 className="text-2xl font-black text-[#16201B]">
              Your registration was not approved
            </h2>
            <p className="text-sm text-[#4A5750] leading-relaxed">
              The account <strong className="text-[#16201B]">{currentUser.email}</strong> does not currently have access to the members-only catalog. If you think this is a mistake, reach out to us directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={WHATSAPP_HELP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#10241E] text-white text-xs font-black inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contact via WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="px-4 py-2.5 rounded-xl bg-[#F3F0EA] hover:bg-[#EAE6DD] border border-[#E2DDD3] text-[#16201B] text-xs font-bold"
            >
              Message on Website
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 rounded-xl text-[#991B1B] hover:bg-[#EF4444]/10 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      <AskUsNote contextLabel="member_gate" />
    </div>
  );
};
