// Shared, accessible form + feedback primitives in the Mtap visual language
// (black / #F9C935 yellow / charcoal, rounded-xl, extrabold labels).
import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, Loader2, X } from 'lucide-react';

export const inputClass = (invalid?: boolean) =>
  `w-full px-3.5 py-2.5 rounded-xl text-sm text-black bg-[#F5F5F5] border outline-none transition-all placeholder:text-[#8A8587] ` +
  (invalid
    ? 'border-rose-400 bg-rose-50/40 focus:ring-2 focus:ring-rose-400/25 focus:bg-white'
    : 'border-[#E7E6E6] focus:bg-white focus:border-[#F9C935] focus:ring-2 focus:ring-[#F9C935]/30');

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => React.ReactNode;
  className?: string;
}

export const Field: React.FC<FieldProps> = ({ label, error, hint, required, children, className }) => {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[11px] font-extrabold uppercase tracking-wider text-[#272324] mb-1.5">
        {label}{required && <span className="text-rose-500 ml-0.5" aria-hidden>*</span>}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': describedBy })}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-xs font-bold text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden />{error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[11px] text-[#8A8587]">{hint}</p>
      ) : null}
    </div>
  );
};

export const PasswordInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }> = ({ invalid, ...props }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={`${inputClass(invalid)} pr-11`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#635E60] hover:text-black hover:bg-[#E7E6E6]/60"
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
};

export const Spinner: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <Loader2 className={`${className} animate-spin`} aria-hidden />
);

export const PrimaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }> = ({ loading, children, className = '', disabled, ...props }) => (
  <button
    {...props}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F9C935] hover:bg-[#E5B31B] text-black text-sm font-extrabold shadow-md shadow-[#F9C935]/25 transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 ${className}`}
  >
    {loading && <Spinner />}
    {children}
  </button>
);

export const SecondaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ children, className = '', ...props }) => (
  <button
    {...props}
    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#272324]/15 bg-white hover:bg-[#F5F5F5] text-black text-sm font-bold transition-all disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F9C935] ${className}`}
  >
    {children}
  </button>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse rounded-lg bg-[#E7E6E6]/70 ${className}`} aria-hidden />
);

export const EmptyState: React.FC<{ icon: React.ElementType; title: string; message?: string; action?: React.ReactNode }> = ({ icon: Icon, title, message, action }) => (
  <div className="text-center py-12 px-4">
    <div className="w-14 h-14 rounded-2xl bg-[#FFF9D2] mx-auto flex items-center justify-center mb-4">
      <Icon className="w-7 h-7 text-black" aria-hidden />
    </div>
    <h3 className="text-base font-black text-black">{title}</h3>
    {message && <p className="text-sm text-[#635E60] mt-1 max-w-sm mx-auto">{message}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3" role="alert">
    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden />
    <div className="flex-1">
      <p className="text-sm font-bold text-rose-800">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 text-xs font-extrabold text-rose-700 underline underline-offset-2 hover:text-rose-900">
          Try again
        </button>
      )}
    </div>
  </div>
);

// Accessible modal dialog: portal, focus trap, Escape to close, focus restore, scroll lock
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: React.ReactNode;
  maxWidth?: string;
  closeLabel?: string;
}> = ({ open, onClose, labelledBy, children, maxWidth = 'max-w-md', closeLabel = 'Close dialog' }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFirst = () => {
      const el = panelRef.current?.querySelector<HTMLElement>('[data-autofocus], input:not([type=hidden]), button, [href], select, textarea');
      el?.focus();
    };
    const t = window.setTimeout(focusFirst, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onCloseRef.current(); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className={`relative w-full ${maxWidth} bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E7E6E6] max-h-[94dvh] overflow-y-auto`}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 p-2 rounded-xl text-[#635E60] hover:text-black hover:bg-[#F5F5F5]"
          aria-label={closeLabel}
        >
          <X className="w-5 h-5" />
        </button>
        {children}
      </motion.div>
    </div>,
    document.body
  );
};
