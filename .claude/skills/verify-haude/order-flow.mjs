// Real order round trip against the LOCAL API: dev login -> create order ->
// stock goes down -> cancel -> stock comes back -> second cancel is refused.
// Usage: node .claude/skills/verify-haude/order-flow.mjs [webOrigin]
// webOrigin must equal the API's FRONTEND_URL, or the Origin check returns 403.

const API = 'http://localhost:3001/api/v1'
const origin = process.argv[2] || 'http://localhost:5173'
const QUANTITY = 1

// The API allows 3 requests per second per client
const pause = () => new Promise((resolve) => setTimeout(resolve, 400))

let cookie = ''
async function call(method, path, body) {
  await pause()
  const res = await fetch(API + path, {
    method,
    redirect: 'manual',
    headers: { origin, cookie, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = undefined }
  return { res, json, text }
}

function check(label, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `  -> ${detail}`}`)
  if (!ok) process.exitCode = 1
  return ok
}

const login = await call('GET', '/auth/dev-login?role=USER&target=web')
cookie = login.res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
if (!check('dev login sets cookies', cookie.includes('access_token'),
  `HTTP ${login.res.status}; is ENABLE_DEV_LOGIN=true?`)) process.exit(1)

const { json: products } = await call('GET', '/products')
const product = products.find((p) => p.isActive && p.stock > QUANTITY)
if (!check('a product is in stock', product, 'restart with: start-api.sh <webOrigin> --seed (never run prisma db seed by hand, it reads .env)')) process.exit(1)
const stock = async () => (await call('GET', `/products/${product.id}`)).json.stock
const before = await stock()

const created = await call('POST', '/orders', {
  items: [{ productId: product.id, quantity: QUANTITY }],
  shippingAddress: {
    name: 'Verify Bot', phone: '0912345678', street: 'Test Road 1',
    city: 'Taipei', postalCode: '110',
  },
  notes: 'verify-haude order-flow',
})
const orderId = created.json?.id ?? created.json?.order?.id
if (!check('order created', created.res.status === 201 && orderId,
  `HTTP ${created.res.status} ${created.text.slice(0, 200)}`)) process.exit(1)

const during = await stock()
check('stock reduced', during === before - QUANTITY, `${before} -> ${during}`)

const cancelled = await call('PATCH', `/orders/${orderId}/cancel`)
check('order cancelled', cancelled.res.ok,
  `HTTP ${cancelled.res.status} ${cancelled.text.slice(0, 200)}`)

const after = await stock()
check('stock restored', after === before, `${before} -> ${after}`)

const again = await call('PATCH', `/orders/${orderId}/cancel`)
const final = await stock()
check('second cancel refused, stock unchanged', !again.res.ok && final === before,
  `HTTP ${again.res.status}, stock ${final}`)
