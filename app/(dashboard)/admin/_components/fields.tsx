import { inputClass } from "./styles";

export function TextField({
  label,
  name,
  defaultValue = "",
  required = false,
  type = "text",
  autoComplete,
  min,
  max,
  hideLabel = false,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  min?: number;
  max?: number;
  hideLabel?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
      <input
        className={inputClass}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        autoComplete={autoComplete}
        min={min}
        max={max}
      />
    </label>
  );
}

export function TextArea({
  label,
  name,
  defaultValue = "",
  rows = 4,
  hideLabel = false,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  rows?: number;
  hideLabel?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
      <textarea className={inputClass} name={name} rows={rows} defaultValue={defaultValue} />
    </label>
  );
}

export function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span>{label}</span>
      <select className={inputClass} name={name} defaultValue={defaultValue}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
