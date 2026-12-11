import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface DSButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#166534] hover:bg-[#14532D] dark:bg-[#047857] dark:hover:bg-[#065F46] text-white border border-transparent shadow-sm',
  secondary:
    'bg-white hover:bg-[#EFEFE9] dark:bg-[#171E1A] dark:hover:bg-[#1F2923] text-[#111311] dark:text-[#F3F5F3] border border-[#CBD0C7] dark:border-[#35443B]',
  ghost:
    'bg-transparent hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] text-[#434B45] dark:text-[#C1CBC3] border border-transparent',
  danger:
    'bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 min-h-[40px] text-xs rounded-lg',
  md: 'px-4 py-2.5 min-h-[44px] text-sm rounded-xl',
  lg: 'px-5 py-3 min-h-[48px] text-sm rounded-xl',
};

export function DSButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: DSButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] disabled:opacity-55 disabled:pointer-events-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </button>
  );
}

const CONTROL_BASE =
  'w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#CBD0C7] dark:border-[#35443B] bg-[#FFFFFF] dark:bg-[#121714] text-sm text-[#111311] dark:text-[#F3F5F3] placeholder:text-[#5C665E] dark:placeholder:text-[#8FA094] focus:outline-none focus:border-[#166534] dark:focus:border-[#34D399] focus:ring-2 focus:ring-[#166534]/15 dark:focus:ring-[#34D399]/20 transition-colors';

export function DSInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${CONTROL_BASE} ${className}`} />;
}

export function DSSelect({
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${CONTROL_BASE} ${className}`}>
      {children}
    </select>
  );
}

export function DSTextarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full px-3.5 py-2.5 rounded-xl border border-[#CBD0C7] dark:border-[#35443B] bg-[#FFFFFF] dark:bg-[#121714] text-sm text-[#111311] dark:text-[#F3F5F3] placeholder:text-[#5C665E] dark:placeholder:text-[#8FA094] focus:outline-none focus:border-[#166534] dark:focus:border-[#34D399] focus:ring-2 focus:ring-[#166534]/15 dark:focus:ring-[#34D399]/20 transition-colors ${className}`}
    />
  );
}

interface DSModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  titleId: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function DSModal({
  isOpen,
  onClose,
  title,
  subtitle,
  titleId,
  maxWidthClass = 'sm:max-w-lg',
  children,
}: DSModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/55 dark:bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`bg-white dark:bg-[#171E1A] text-[#111311] dark:text-[#F3F5F3] w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#E2E4DE] dark:border-[#242E28] shadow-[var(--shadow-elevated)] p-6`}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E4DE] dark:border-[#242E28]">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-display text-xl font-bold tracking-tight text-[#111311] dark:text-[#F3F5F3]"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="w-10 h-10 rounded-xl border border-[#E2E4DE] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#121714] flex items-center justify-center text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SkeletonProductCard() {
  return (
    <div
      aria-hidden="true"
      className="bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] rounded-2xl overflow-hidden flex flex-col"
    >
      <div className="aspect-[4/3] w-full skeleton-shimmer border-b border-[#E2E4DE] dark:border-[#242E28]" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-28 rounded skeleton-shimmer" />
        <div className="h-5 w-3/4 rounded skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        <div className="h-5 w-24 rounded skeleton-shimmer mt-2" />
        <div className="pt-2 flex gap-2">
          <div className="h-10 flex-1 rounded-xl skeleton-shimmer" />
          <div className="h-10 w-16 rounded-xl skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}
