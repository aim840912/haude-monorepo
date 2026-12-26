/** The tour's calendar day (YYYY-MM-DD). The API sends it as a UTC-midnight timestamp. */
export function getTourDay(date: string): string {
  return date.slice(0, 10)
}

/**
 * Built by hand, not with toLocaleDateString: Node and Chrome space the weekday
 * differently, which breaks hydration on the server-rendered detail page.
 */
export function formatTourDate(date: string): string {
  const [year, month, day] = getTourDay(date).split('-').map(Number)
  const weekday = '日一二三四五六'[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${year}年${month}月${day}日（${weekday}）`
}
