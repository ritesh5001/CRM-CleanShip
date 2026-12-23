import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
type Size = 'sm' | 'md';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  // Ink pill: the one loud thing on a glass screen.
  primary:
    'bg-brand-600 text-white shadow-pill hover:bg-brand-700 disabled:opacity-50 dark:shadow-none',
  // Frosted pill with a white hairline, like the surfaces around it.
  secondary:
    'glass text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-white/10',
  danger: 'bg-rose-600 text-white shadow-pill hover:bg-rose-700 disabled:opacity-50',
  success: 'bg-emerald-600 text-white shadow-pill hover:bg-emerald-700 disabled:opacity-50',
  ghost: 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10',
};

// Buttons are roomier on phones and snap back to the dense desktop metrics at
// `md` — the same breakpoint where the tables and sidebar come back.
const sizes: Record<Size, string> = {
  sm: 'min-h-9 px-3.5 py-2 text-xs md:min-h-0 md:px-3 md:py-1.5',
  md: 'min-h-11 px-5 py-2.5 text-sm md:min-h-0 md:px-4 md:py-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className = '',
  children,
  disabled,
  ...rest
}: Props) {
  return (
    <button
      className={`inline-flex touch-manipulation items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-[background-color,box-shadow,transform] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
