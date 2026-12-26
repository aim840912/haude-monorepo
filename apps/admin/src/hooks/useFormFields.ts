import { useState } from 'react'

/**
 * State of an edit form. `bind('name')` gives a field its value and onChange:
 *
 *   const form = useFormFields({ name: product.name })
 *   <TextField label="名稱" {...form.bind('name')} />
 *
 * The initial values are read once, so mount the form anew for each record.
 */
export function useFormFields<T extends object>(initial: T) {
  const [values, setValues] = useState(initial)
  const set = (patch: Partial<T>) => setValues((current) => ({ ...current, ...patch }))
  const bind = <K extends keyof T>(key: K) => ({
    value: values[key],
    onChange: (value: T[K]) => set({ [key]: value } as unknown as Partial<T>),
  })
  return { values, set, bind }
}
