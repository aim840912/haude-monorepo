import { lazy, type ComponentType } from 'react'

const RELOADED_AT = 'reloaded-for-update'
const RETRY_AFTER_MS = 60_000

/** False when we just reloaded: the page is broken for another reason, so show the error */
function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_AT))
    if (Date.now() - last < RETRY_AFTER_MS) return false
    sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  } catch {
    return false // no storage, no way to tell a second attempt from the first
  }
  window.location.reload()
  return true
}

/**
 * A page downloaded when first opened. After a deploy, a tab that was already
 * open asks for a file that no longer exists; reloading gets the new version.
 */
export function lazyPage<Name extends string>(
  load: () => Promise<Record<Name, ComponentType>>,
  name: Name
) {
  return lazy(async () => {
    try {
      return { default: (await load())[name] }
    } catch (error) {
      if (!reloadOnce()) throw error
      return new Promise<never>(() => {}) // keep "loading" on screen until the reload
    }
  })
}
