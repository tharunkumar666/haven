import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

/**
 * The one form field in the product.
 *
 * Label, control, error, in that order, wired with aria-describedby. Every
 * screen uses it so an error always appears in the same place and sounds the
 * same.
 */
interface Base {
  id: string;
  label: string;
  hint?: string;
  error?: string | undefined;
}

function Shell({ id, label, hint, error, children }: Base & { children: ReactNode }) {
  return (
    <div className="f">
      <label className="f__label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="f__hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="f__error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

const describe = (id: string, hint?: string, error?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({
  id,
  label,
  hint,
  error,
  ...rest
}: Base & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Shell id={id} label={label} hint={hint} error={error}>
      <input
        className="f__input"
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, hint, error)}
        {...rest}
      />
    </Shell>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  children,
  ...rest
}: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Shell id={id} label={label} hint={hint} error={error}>
      <select
        className="f__input"
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, hint, error)}
        {...rest}
      >
        {children}
      </select>
    </Shell>
  );
}
