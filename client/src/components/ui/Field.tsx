import { forwardRef } from 'react';
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';

// Frosted inputs: translucent fill, white hairline, a soft ink ring on focus.
const base =
  'w-full min-h-11 rounded-xl border border-slate-900/10 bg-white/70 px-3.5 py-2 text-sm text-slate-800 shadow-[inset_0_1px_2px_rgb(20_20_50/0.06)] outline-none transition placeholder:text-slate-400 focus:border-brand-300 focus:bg-white/90 focus:ring-4 focus:ring-brand-100/70 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-400/50 dark:focus:bg-white/10 dark:focus:ring-brand-500/15 md:min-h-0';

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
      {children}
    </label>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="mt-1 text-xs text-rose-600">{children}</p>;
}

// Ref-forwarding so callers can focus a field (e.g. the contact form autofocuses
// its first input when it opens).
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input(props, ref) {
    return <input ref={ref} {...props} className={`${base} ${props.className ?? ''}`} />;
  }
);

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${base} ${props.className ?? ''}`} />;
}

// pr-8 keeps a long option label from running under the native dropdown arrow —
// at 16px (the mobile form-control size) that collision is unavoidable otherwise.
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`${base} truncate pr-8 ${props.className ?? ''}`}
    />
  );
}
