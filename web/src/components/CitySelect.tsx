import { CITIES } from '@saath-home/shared';

/**
 * A native select over the fixed city list.
 *
 * Deliberately not a typeahead. Route keys have to match exactly for the search
 * index to work, a native select is already accessible on every phone, and the
 * list is 66 entries, which is small enough to read.
 */
export interface CitySelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (slug: string) => void;
  /** Hidden from the list, so one trip cannot start and end in one place. */
  exclude?: string;
  error?: string | undefined;
  required?: boolean;
}

export function CitySelect({ id, label, value, onChange, exclude, error, required }: CitySelectProps) {
  const describedBy = error ? `${id}-error` : undefined;
  return (
    <div>
      <label className="field" htmlFor={id}>
        <span>{label}</span>
        <select
          id={id}
          name={id}
          value={value}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Choose a city</option>
          {CITIES.filter((c) => c.slug !== exclude).map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}, {c.state}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <p className="help err" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
