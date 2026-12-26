import { useState } from 'react'

/**
 * Which record is open in the edit window. "New" first creates a draft and
 * opens that, because images can only be attached to a record that exists.
 */
export function useDraftEditor<T>(createDraft: () => Promise<T | null>) {
  const [editing, setEditing] = useState<T | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startNew = async () => {
    setIsPending(true)
    setError(null)
    const draft = await createDraft()
    setIsPending(false)
    if (draft) setEditing(draft)
    else setError('無法新增，請稍後再試')
  }

  return {
    editing,
    edit: setEditing,
    close: () => setEditing(null),
    /** Spread into ListPage's `create` */
    create: { onClick: startNew, isPending, error },
  }
}
