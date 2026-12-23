import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useBodyScrollLock } from './Sheet';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };

export function Modal({ open, onClose, title, children, footer, size = 'md' }: Props) {
  // Without this the page keeps scrolling under the sheet on iOS, and the modal
  // "jumps" back to a different scroll position when it closes.
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 backdrop-blur-[2px] dark:bg-black/50 sm:items-center sm:p-4">
      {/* Backdrop click-to-dismiss, behind the panel. */}
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default" />
      <div
        className={`relative flex max-h-[92dvh] w-full ${sizes[size]} flex-col rounded-t-3xl glass-float glass-dialog sm:max-h-[92vh] sm:rounded-3xl`}
      >
        <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-4 sm:px-6 sm:pt-5">
          <h3 className="min-w-0 truncate pr-2 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="tap -mr-1 flex shrink-0 items-center justify-center rounded-full p-2 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>
        <div className="overscroll-none-y flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>
        {footer ? (
          <div className="shrink-0 border-t border-slate-200 px-5 pb-safe pt-3 dark:border-slate-700 sm:px-6">
            <div className="pb-3">{footer}</div>
          </div>
        ) : (
          <div className="pb-safe shrink-0 sm:hidden" />
        )}
      </div>
    </div>
  );
}
