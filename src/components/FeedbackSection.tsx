import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  MessageSquare,
  Send,
  Star,
  X,
  AlertCircle,
} from 'lucide-react';
import { LocationConfig, ShitaOpinion } from '../types/dashboard';

export const FEEDBACK_RECIPIENT_EMAIL = 'ishapcha770@gmail.com';
const FEEDBACK_HISTORY_KEY = 'orah_feedback_history_v1';

export type FeedbackCategory =
  | 'suggestion'
  | 'bug'
  | 'zmanim'
  | 'general';

interface FeedbackRecord {
  id: string;
  category: FeedbackCategory;
  rating: number;
  name: string;
  email: string;
  message: string;
  sentAt: string;
  method: 'direct' | 'mailto' | 'copied';
}

const CATEGORY_OPTIONS: { id: FeedbackCategory; label: string }[] = [
  { id: 'suggestion', label: 'Suggestion' },
  { id: 'bug', label: 'Bug Report' },
  { id: 'zmanim', label: 'Zmanim & Luach' },
  { id: 'general', label: 'General' },
];

export interface FeedbackContextInfo {
  location: LocationConfig;
  shita: ShitaOpinion;
  displaySurface: 'auto' | 'tablet' | 'tv';
  language: string;
}

interface FeedbackFormProps {
  context: FeedbackContextInfo;
  compact?: boolean;
  onSuccess?: () => void;
}

function buildMailtoHref(
  category: FeedbackCategory,
  rating: number,
  name: string,
  email: string,
  message: string,
  contextBlock: string
): string {
  const categoryLabel =
    CATEGORY_OPTIONS.find((c) => c.id === category)?.label || 'Feedback';
  const subject = `[Orah Feedback · ${categoryLabel}]${
    rating > 0 ? ` (${rating}/5)` : ''
  }`;
  const lines = [
    message.trim(),
    '',
    '---',
    `Category: ${categoryLabel}`,
    rating > 0 ? `Rating: ${rating} / 5` : null,
    name.trim() ? `From: ${name.trim()}` : null,
    email.trim() ? `Reply-To: ${email.trim()}` : null,
    contextBlock || null,
  ].filter((line): line is string => line !== null);

  return `mailto:${FEEDBACK_RECIPIENT_EMAIL}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(lines.join('\n'))}`;
}

function saveFeedbackHistory(record: FeedbackRecord) {
  try {
    const raw = localStorage.getItem(FEEDBACK_HISTORY_KEY);
    const existing: FeedbackRecord[] = raw ? JSON.parse(raw) : [];
    const next = [record, ...(Array.isArray(existing) ? existing : [])].slice(
      0,
      10
    );
    localStorage.setItem(FEEDBACK_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export const FeedbackForm: React.FC<FeedbackFormProps> = ({
  context,
  compact = false,
  onSuccess,
}) => {
  const [category, setCategory] = useState<FeedbackCategory>('suggestion');
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [includeContext, setIncludeContext] = useState<boolean>(true);
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'sent' | 'fallback'
  >('idle');
  const [errorText, setErrorText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const contextSummary = includeContext
    ? `App Context: ${context.location.name} (${context.location.tzid}) · Shita: ${context.shita} · Surface: ${context.displaySurface} · Lang: ${context.language}`
    : '';

  const mailtoHref = buildMailtoHref(
    category,
    rating,
    name,
    email,
    message,
    contextSummary
  );

  const handleCopyMessage = async () => {
    const categoryLabel =
      CATEGORY_OPTIONS.find((c) => c.id === category)?.label || 'Feedback';
    const text = [
      `To: ${FEEDBACK_RECIPIENT_EMAIL}`,
      `Subject: Orah Feedback · ${categoryLabel}${
        rating > 0 ? ` (${rating}/5)` : ''
      }`,
      name.trim() ? `From: ${name.trim()}` : null,
      email.trim() ? `Email: ${email.trim()}` : null,
      '',
      message.trim(),
      contextSummary ? `\n${contextSummary}` : null,
    ]
      .filter((l): l is string => l !== null)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      saveFeedbackHistory({
        id: `fb-${Date.now()}`,
        category,
        rating,
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        sentAt: new Date().toISOString(),
        method: 'copied',
      });
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 3) {
      setErrorText('Please enter a short message before sending.');
      return;
    }

    setErrorText('');
    setStatus('submitting');

    const categoryLabel =
      CATEGORY_OPTIONS.find((c) => c.id === category)?.label || 'Feedback';

    try {
      const response = await fetch(
        `https://formsubmit.co/ajax/${FEEDBACK_RECIPIENT_EMAIL}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: `Orah Feedback · ${categoryLabel}${
              rating > 0 ? ` (${rating}/5)` : ''
            }`,
            _template: 'table',
            _captcha: 'false',
            category: categoryLabel,
            rating: rating > 0 ? `${rating} / 5` : 'Not rated',
            name: name.trim() || 'Orah User',
            email: email.trim() || 'Not provided',
            message: trimmedMessage,
            context: contextSummary || 'Not included',
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Direct delivery unavailable');
      }

      const data = await response.json().catch(() => null);
      if (data && data.success === 'false') {
        throw new Error(data.message || 'Direct delivery unavailable');
      }

      saveFeedbackHistory({
        id: `fb-${Date.now()}`,
        category,
        rating,
        name: name.trim(),
        email: email.trim(),
        message: trimmedMessage,
        sentAt: new Date().toISOString(),
        method: 'direct',
      });

      setStatus('sent');
      if (onSuccess) onSuccess();
    } catch {
      setStatus('fallback');
    }
  };

  const handleReset = () => {
    setMessage('');
    setRating(0);
    setHoverRating(0);
    setErrorText('');
    setStatus('idle');
  };

  if (status === 'sent') {
    return (
      <div className="rounded-xl border border-emerald-200/90 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Feedback sent
            </h4>
            <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5 leading-relaxed">
              Thank you for sharing your note with{' '}
              <span className="font-mono text-stone-800 dark:text-stone-200">
                {FEEDBACK_RECIPIENT_EMAIL}
              </span>
              .
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 hover:bg-stone-800 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Send another note
          </button>
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:border-amber-600/60 transition-colors whitespace-nowrap shrink-0"
          >
            <Mail className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>Open copy in Mail app</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Category Selector + Optional Rating */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-900/90 border border-stone-200/80 dark:border-stone-800"
          role="group"
          aria-label="Feedback category"
        >
          {CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCategory(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#1C1F2B] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Optional Star Rating */}
        <div
          className="inline-flex items-center gap-0.5"
          role="group"
          aria-label="Experience rating"
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = (hoverRating || rating) >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setRating(rating === star ? 0 : star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                aria-label={`Rate ${star} out of 5 stars`}
                className="p-1 rounded transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
              >
                <Star
                  className={`w-4 h-4 transition-colors ${
                    filled
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-stone-300 dark:text-stone-700'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Message Textarea */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor={compact ? 'footer-feedback-msg' : 'modal-feedback-msg'}
            className="text-xs font-medium text-stone-700 dark:text-stone-300"
          >
            Your feedback
          </label>
          <span className="text-[11px] font-mono tabular-nums text-stone-400 dark:text-stone-500">
            {message.length}/1500
          </span>
        </div>
        <textarea
          id={compact ? 'footer-feedback-msg' : 'modal-feedback-msg'}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value.slice(0, 1500));
            if (errorText) setErrorText('');
            if (status === 'fallback') setStatus('idle');
          }}
          rows={compact ? 3 : 4}
          required
          placeholder="Share an idea, report a Zmanim or UI issue, or request a new Luach widget..."
          className="w-full rounded-lg border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-[#0F1119] px-3 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-600/40 focus:border-amber-600 transition-colors resize-y"
        />
      </div>

      {/* Optional Name & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name (optional)"
          aria-label="Your name"
          className="w-full rounded-lg border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-[#0F1119] px-3 py-2 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-600/40 focus:border-amber-600 transition-colors"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email for reply (optional)"
          aria-label="Your email"
          className="w-full rounded-lg border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-[#0F1119] px-3 py-2 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-600/40 focus:border-amber-600 transition-colors"
        />
      </div>

      {/* Include App Context Toggle */}
      <label className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={includeContext}
          onChange={(e) => setIncludeContext(e.target.checked)}
          className="rounded border-stone-300 dark:border-stone-700 text-amber-700 focus:ring-amber-600"
        />
        <span className="truncate">
          Include active city ({context.location.name}) & Shita ({context.shita})
        </span>
      </label>

      {errorText && (
        <div
          role="alert"
          className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      {/* Fallback Banner when Offline or Direct Delivery Blocked */}
      {status === 'fallback' && (
        <div className="rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-2">
          <p className="text-xs text-stone-700 dark:text-stone-200 leading-relaxed">
            Direct web delivery could not connect right now. Send your prepared
            note directly via your email app or copy it for{' '}
            <span className="font-mono">{FEEDBACK_RECIPIENT_EMAIL}</span>:
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={mailtoHref}
              onClick={() =>
                saveFeedbackHistory({
                  id: `fb-${Date.now()}`,
                  category,
                  rating,
                  name: name.trim(),
                  email: email.trim(),
                  message: message.trim(),
                  sentAt: new Date().toISOString(),
                  method: 'mailto',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 hover:bg-amber-800 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Send via Email App</span>
            </a>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:border-amber-600/60 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Note</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Submit Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 min-w-0">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1.5 hover:text-amber-700 dark:hover:text-amber-400 transition-colors truncate"
            title={`Open email draft to ${FEEDBACK_RECIPIENT_EMAIL}`}
          >
            <Mail className="w-3.5 h-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
            <span className="font-mono text-[11px] truncate">
              {FEEDBACK_RECIPIENT_EMAIL}
            </span>
          </a>
        </div>

        <button
          type="submit"
          disabled={status === 'submitting' || message.trim().length < 3}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-stone-900 dark:bg-amber-600 text-white dark:text-stone-950 hover:bg-stone-800 dark:hover:bg-amber-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {status === 'submitting' ? 'Sending...' : 'Send Feedback'}
          </span>
        </button>
      </div>
    </form>
  );
};

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: FeedbackContextInfo;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  context,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orah-feedback-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#FAF8F5] dark:bg-[#14161F] border border-stone-200/90 dark:border-stone-800 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2
                id="orah-feedback-modal-title"
                className="text-base font-semibold text-stone-900 dark:text-stone-100 leading-tight"
              >
                Send Feedback
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                Direct to {FEEDBACK_RECIPIENT_EMAIL}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback form"
            className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <FeedbackForm context={context} />
        </div>
      </div>
    </div>
  );
};
