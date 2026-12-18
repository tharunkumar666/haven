import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

/**
 * The one form field in the product.
 *
 * Label, control, error, in that order, wired with aria-describedby. Every
 * screen uses it so an error always appears in the same place and sounds the
 * same.
 *
 * The label carries the caption and the control, because the theme draws the
 * caption inside the control's own box. The hint and the error sit outside it,
 * since a paragraph cannot live in a label.
 */
interface Base {
  id: string;
  label: string;
  hint?: string;
  error?: string | undefined;
}

function Shell({ id, label, hint, error, children }: Base & { children: ReactNode }) {
  return (
    <div>
      <label className="field" htmlFor={id}>
        <span>{label}</span>
        {children}
      </label>
      {hint && !error ? (
        <p className="help" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="help err" id={`${id}-error`} role="alert">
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
