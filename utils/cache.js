/**
 * Lightweight in-memory cache for public API responses.
 * Prevents hitting MongoDB on every page load.
 * Cache auto-expires so new products/categories show up promptly.
 */

const store = new Map()

function get(key) {
  const entry = store.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    store.delete(key)
    return null
  }
  return entry.value
}

function set(key, value, ttlSeconds = 60) {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  })
}

function del(key) {
  store.delete(key)
}

/**
 * Delete all keys that start with a prefix.
 * Call bust('products') after any product write to clear the product cache.
 */
function bust(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key)
  }
}

/**
 * Express middleware factory — caches GET responses as JSON.
 *
 * Usage:
 *   router.get('/', cacheMiddleware('categories', 120), async (req, res) => { ... })
 */
function cacheMiddleware(prefix, ttlSeconds = 120) {
  return (req, res, next) => {
    if (req.method !== 'GET') return next()

    const key = `${prefix}:${req.originalUrl}`
    const cached = get(key)

    if (cached) {
      res.setHeader('X-Cache', 'HIT')
      return res.json(cached)
    }

    const originalJson = res.json.bind(res)
    res.json = (body) => {
      if (res.statusCode === 200) set(key, body, ttlSeconds)
      res.setHeader('X-Cache', 'MISS')
      return originalJson(body)
    }

    next()
  }
}

module.exports = { get, set, del, bust, cacheMiddleware }
