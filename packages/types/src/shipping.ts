/**
 * Shipping fee rules. Single source of truth for the API (which charges the
 * fee) and the web shop (which shows it before the order is placed), so the
 * total a customer sees is the total they are charged.
 *
 * Gold members ship free; callers apply that, since it comes from the
 * member level config.
 */
export const BASE_SHIPPING_FEE = 60
export const FREE_SHIPPING_THRESHOLD = 1000
const REMOTE_AREA_SURCHARGE = 40
const REMOTE_AREAS = ['離島', '山區']

/** `subtotal` is before discounts; `city` is unknown until checkout */
export function calculateShippingFee(subtotal: number, city = ''): number {
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0
  const isRemoteArea = REMOTE_AREAS.some((area) => city.includes(area))
  return isRemoteArea ? BASE_SHIPPING_FEE + REMOTE_AREA_SURCHARGE : BASE_SHIPPING_FEE
}
