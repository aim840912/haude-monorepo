import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { Combobox } from '../ui/Combobox'

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent'

interface FieldProps {
  label: string
  /** Marks the label only; the form checks the value so it can explain what is missing */
  required?: boolean
  hint?: ReactNode
}

function Field({ label, required, hint, id, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'required' | 'id'>

interface TextFieldProps extends FieldProps, InputProps {
  value: string
  onChange: (value: string) => void
}

export function TextField({ label, required, hint, value, onChange, className = '', ...input }: TextFieldProps) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} id={id}>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${INPUT_CLASS} ${className}`}
        {...input}
      />
    </Field>
  )
}

interface NumberFieldProps extends FieldProps, InputProps {
  /** '' when blank */
  value: number | ''
  onChange: (value: number | '') => void
}

export function NumberField({ label, required, hint, value, onChange, ...input }: NumberFieldProps) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} id={id}>
      <input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        className={INPUT_CLASS}
        {...input}
      />
    </Field>
  )
}

interface TextAreaFieldProps extends FieldProps {
  value: string
  onChange: (value: string) => void
  rows?: number
}

export function TextAreaField({ label, required, hint, value, onChange, rows = 3 }: TextAreaFieldProps) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} id={id}>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className={`${INPUT_CLASS} resize-none`}
      />
    </Field>
  )
}

interface SelectFieldProps<T extends string> extends FieldProps {
  value: T
  onChange: (value: T) => void
  /** value -> text, in display order */
  options: Record<T, string>
}

export function SelectField<T extends string>({
  label,
  required,
  hint,
  value,
  onChange,
  options,
}: SelectFieldProps<T>) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} id={id}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={INPUT_CLASS}>
        {(Object.entries(options) as [T, string][]).map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  )
}

interface ComboboxFieldProps extends FieldProps {
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
}

/** Text with suggestions */
export function ComboboxField({ label, required, hint, ...combobox }: ComboboxFieldProps) {
  const id = useId()
  return (
    <Field label={label} required={required} hint={hint} id={id}>
      <Combobox inputId={id} {...combobox} />
    </Field>
  )
}

interface ToggleFieldProps {
  label: string
  value: boolean
  onChange: (value: boolean) => void
}

/** Yes/no as two radio buttons, for choices whose "no" needs its own name */
export function RadioField({ label, value, onChange, on, off }: ToggleFieldProps & { on: string; off: string }) {
  const name = useId()
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-gray-700 mb-2">{label}</legend>
      <div className="flex items-center gap-4">
        {[
          { option: true, text: on },
          { option: false, text: off },
        ].map(({ option, text }) => (
          <label key={text} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
              className="w-4 h-4 text-green-600 focus:ring-green-500"
            />
            <span className="text-sm text-gray-700">{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function CheckboxField({ label, value, onChange }: ToggleFieldProps) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
      />
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  )
}
