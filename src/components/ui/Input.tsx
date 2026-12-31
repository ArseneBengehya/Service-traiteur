import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/format";

const baseFieldClass =
  "w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted/70 transition-colors focus:border-ambre focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed";

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  id?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function FieldWrapper({
  label,
  error,
  hint,
  id,
  required,
  children,
  className,
}: FieldWrapperProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-fg">
          {label}
          {required && <span className="ml-1 text-corail">*</span>}
        </label>
      )}
      {children}
      {error && <p className="text-xs font-medium text-corail">{error}</p>}
      {!error && hint && <p className="text-xs text-fg-muted">{hint}</p>}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  error,
  hint,
  id,
  required,
  className,
  ...props
}: InputProps) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={id} required={required}>
      <input
        id={id}
        required={required}
        className={cn(baseFieldClass, error && "border-corail focus:border-corail", className)}
        {...props}
      />
    </FieldWrapper>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  id,
  required,
  className,
  rows = 3,
  ...props
}: TextareaProps) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={id} required={required}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={cn(
          baseFieldClass,
          "resize-y",
          error && "border-corail focus:border-corail",
          className,
        )}
        {...props}
      />
    </FieldWrapper>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Select({
  label,
  error,
  hint,
  id,
  required,
  className,
  children,
  ...props
}: SelectProps) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={id} required={required}>
      <select
        id={id}
        required={required}
        className={cn(
          baseFieldClass,
          "cursor-pointer",
          error && "border-corail focus:border-corail",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}
