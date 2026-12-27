/**
 * Deterministic SEO & GEO (Generative Engine Optimization) Live Site Auditor
 * Aligned with open-source GitHub SEO/GEO skills:
 * - zubair-trabzada/geo-seo-claude (Composite GEO Score, 14+ AI bots, citability, llms.txt)
 * - AgriciDaniel/claude-seo (Technical SEO, Schema.org entity graph, SPA raw HTML checks)
 * - seo-skills/geo-audit-skill (Deterministic pass/fail verification)
 *
 * Usage: node scripts/audit-seo-geo.mjs [https://role.wedstory.top]
 */

const BASE = (process.argv[2] || 'https://role.wedstory.top').replace(/\/$/, '')
const ROUTES = ['/', '/poses', '/costumes', '/portraits', '/characters', '/character-studio', '/backgrounds', '/studio', '/guide', '/settings']
const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'Bytespider',
  'Baiduspider',
]

async function fetchRaw(pathOrUrl, ua = 'GPTBot/1.0 (+https://openai.com/gptbot)') {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${BASE}${pathOrUrl}`
  const res = await fetch(url, {
    redirect: 'manual',
    headers: { 'User-Agent': ua, 'Accept-Encoding': 'gzip, deflate' },
  })
  const text = await res.text()
  return { url, status: res.status, headers: res.headers, text }
}

function matchOne(html, regex) {
  const m = html.match(regex)
  return m ? m[1].trim() : ''
}

function extractJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  const types = new Set()
  let validCount = 0
  for (const b of blocks) {
    try {
      const parsed = JSON.parse(b[1])
      validCount++
      const list = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed]
      for (const node of list) {
        if (node && node['@type']) {
          const t = Array.isArray(node['@type']) ? node['@type'] : [node['@type']]
          t.forEach((x) => types.add(x))
        }
      }
    } catch {
      return { valid: false, types: [] }
    }
  }
  return { valid: validCount > 0, types: [...types] }
}

async function run() {
  console.log(`\n=== SEO & GEO Deterministic Audit: ${BASE} ===\n`)
  const checks = []
  const add = (category, weight, name, pass, detail) => checks.push({ category, weight, name, pass, detail })

  // 1. AI Crawler Access (15 pts)
  const robots = await fetchRaw('/robots.txt')
  add('Crawler Access', 3, 'robots.txt returns 200 OK', robots.status === 200, `HTTP ${robots.status}`)
  const hasSitemapInRobots = robots.text.includes(`Sitemap: ${BASE}/sitemap.xml`)
  add('Crawler Access', 3, 'robots.txt points to canonical sitemap.xml', hasSitemapInRobots, hasSitemapInRobots ? `${BASE}/sitemap.xml` : 'mismatch')
  const botsAllowed = AI_BOTS.filter((b) => robots.text.includes(`User-agent: ${b}`))
  add('Crawler Access', 6, 'Explicit AI crawler directives (10+ bots)', botsAllowed.length >= 10, `${botsAllowed.length}/${AI_BOTS.length} bots`)
  const apiBlocked = robots.text.includes('Disallow: /api/')
  add('Crawler Access', 3, 'API proxy excluded from crawling (/api/)', apiBlocked, apiBlocked ? 'Disallow: /api/' : 'missing')

  // 2. AI Discovery Files & Sitemap (15 pts)
  const llms = await fetchRaw('/llms.txt')
  const llmsOk = llms.status === 200 && !llms.text.includes('<!DOCTYPE') && llms.text.includes('# ') && llms.text.includes('> ')
  add('AI Discovery', 4, '/llms.txt available & structured Markdown', llmsOk, `HTTP ${llms.status}, ${llms.text.length} bytes`)
  const llmsFull = await fetchRaw('/llms-full.txt')
  const llmsFullOk = llmsFull.status === 200 && !llmsFull.text.includes('<!DOCTYPE') && llmsFull.text.includes('# ') && llmsFull.text.length > 3000
  add('AI Discovery', 3, '/llms-full.txt comprehensive reference available', llmsFullOk, `HTTP ${llmsFull.status}, ${llmsFull.text.length} bytes`)
  const sitemap = await fetchRaw('/sitemap.xml')
  const sitemapUrls = [...sitemap.text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim())
  add('AI Discovery', 4, '/sitemap.xml lists all 10 canonical routes', sitemap.status === 200 && sitemapUrls.length >= ROUTES.length && sitemapUrls.every((u) => u.startsWith(BASE)), `${sitemapUrls.length} URLs`)
  const manifest = await fetchRaw('/site.webmanifest')
  let manifestJsonOk = false
  try {
    manifestJsonOk = manifest.status === 200 && Boolean(JSON.parse(manifest.text).name)
  } catch {}
  const ogImg = await fetch(`${BASE}/og-cover.jpg`, { method: 'HEAD' })
  const ogIsImage = ogImg.status === 200 && (ogImg.headers.get('content-type') || '').startsWith('image/')
  add('AI Discovery', 4, 'site.webmanifest (valid JSON) & og-cover.jpg (image/*) return 200 OK', manifestJsonOk && ogIsImage, `manifestJson=${manifestJsonOk}, ogImage=${ogIsImage}`)

  // 3. Per-Route Prerendered HTML & Meta Hygiene (25 pts)
  const routeResults = await Promise.all(ROUTES.map((r) => fetchRaw(r)))
  const all200 = routeResults.every((r) => r.status === 200)
  add('Prerender & Meta', 6, 'All 10 routes return 200 OK (no 301 slash redirect loops)', all200, routeResults.map((r) => `${new URL(r.url).pathname}:${r.status}`).join(', '))

  const titles = new Set()
  const descriptions = new Set()
  let canonicalOk = 0
  let noStaleDomain = true
  let nonEmptyRoot = 0
  let hasFooter = 0
  const allSchemaTypes = new Set()
  let schemaValidRoutes = 0

  for (let i = 0; i < ROUTES.length; i++) {
    const r = routeResults[i]
    const route = ROUTES[i]
    const expectedCanonical = `${BASE}${route === '/' ? '/' : route}`
    const title = matchOne(r.text, /<title>([\s\S]*?)<\/title>/i)
    const desc = matchOne(r.text, /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)
    const canonical = matchOne(r.text, /<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i)
    if (title) titles.add(title)
    if (desc) descriptions.add(desc)
    if (canonical === expectedCanonical) canonicalOk++
    if (r.text.includes('anhao.app')) noStaleDomain = false
    if (r.text.includes('<h1') && r.text.includes('<main')) nonEmptyRoot++
    if (r.text.includes('<footer')) hasFooter++

    const ld = extractJsonLd(r.text)
    if (ld.valid) schemaValidRoutes++
    ld.types.forEach((t) => allSchemaTypes.add(t))
  }

  add('Prerender & Meta', 5, 'Unique <title> across all 10 routes', titles.size === ROUTES.length, `${titles.size}/${ROUTES.length} unique`)
  add('Prerender & Meta', 4, 'Unique <meta description> across all 10 routes', descriptions.size === ROUTES.length, `${descriptions.size}/${ROUTES.length} unique`)
  add('Prerender & Meta', 5, 'Exact route-level canonical URLs & zero stale domain', canonicalOk === ROUTES.length && noStaleDomain, `canonical=${canonicalOk}/${ROUTES.length}, staleDomain=${!noStaleDomain}`)
  add('Prerender & Meta', 5, 'Non-empty raw HTML (<main>, <h1>, <footer>) for non-JS crawlers', nonEmptyRoot === ROUTES.length && hasFooter === ROUTES.length, `main+h1=${nonEmptyRoot}/${ROUTES.length}, footer=${hasFooter}/${ROUTES.length}`)

  // 4. Schema.org Structured Data (15 pts)
  add('Structured Data', 6, 'Valid JSON-LD on all 10 routes', schemaValidRoutes === ROUTES.length, `${schemaValidRoutes}/${ROUTES.length} routes`)
  const requiredSchemas = ['Organization', 'WebSite', 'WebApplication', 'CollectionPage', 'Dataset', 'FAQPage', 'HowTo', 'BreadcrumbList']
  const foundSchemas = requiredSchemas.filter((s) => allSchemaTypes.has(s))
  add('Structured Data', 9, 'Rich Schema.org entity graph coverage (8 types)', foundSchemas.length === requiredSchemas.length, `${foundSchemas.length}/${requiredSchemas.length}: ${foundSchemas.join(', ')}`)

  // 5. GEO Citability & E-E-A-T (20 pts)
  const homeHtml = routeResults[0].text
  const guideHtml = routeResults[ROUTES.indexOf('/guide')].text
  const hasStats = ['5,898', '1,000', '98', '490', '2,505', '1,499', '404'].every((n) => homeHtml.includes(n) && llmsFull.text.includes(n))
  add('GEO Citability', 6, 'Verified catalog statistics across HTML & llms-full.txt', hasStats, hasStats ? '5,898 / 1,000 / 98 / 490 / 2,505 / 1,499 / 404 verified' : 'missing numbers')
  const hasTable = guideHtml.includes('<table') && llmsFull.text.includes('| :--- |') && llmsFull.text.includes('Google Gemini')
  add('GEO Citability', 5, 'Structured comparison tables for LLM extraction (/guide & llms-full.txt)', hasTable, hasTable ? 'HTML + Markdown tables present' : 'missing table')
  const hasFaqBlocks = homeHtml.includes('FAQPage') && guideHtml.includes('常见问题')
  add('GEO Citability', 5, 'Answer-first FAQ blocks aligned with JSON-LD FAQPage', hasFaqBlocks, hasFaqBlocks ? 'present on / and /guide' : 'missing')
  const hasEeat = homeHtml.includes('CC0 1.0') && homeHtml.includes('llms.txt') && homeHtml.includes('本地浏览器')
  const targetKeywords = ['Role', '设置角色图的脸', '发型', 'AI角色三视图生成器', '上传角色图或输入描述', '人物三视图', '表情表', '姿势表', '完整角色设定']
  const kwOk = targetKeywords.every((kw) => homeHtml.includes(kw) || llmsFull.text.includes(kw)) && !homeHtml.includes('POSE & CHARACTER')
  add('GEO Citability', 4, 'E-E-A-T trust signals, Role branding & target character-sheet keywords', hasEeat && kwOk, `eeat=${hasEeat}, roleKeywords=${kwOk}`)

  // 6. Security & Technical Headers (10 pts)
  const h = routeResults[0].headers
  const hsts = Boolean(h.get('strict-transport-security'))
  const nosniff = (h.get('x-content-type-options') || '').toLowerCase().includes('nosniff')
  const referrer = Boolean(h.get('referrer-policy'))
  const llmsCt = (llms.headers.get('content-type') || '').toLowerCase().includes('utf-8')
  add('Technical', 4, 'HSTS + X-Content-Type-Options + Referrer-Policy', hsts && nosniff && referrer, `hsts=${hsts}, nosniff=${nosniff}, referrer=${referrer}`)
  add('Technical', 3, 'UTF-8 Content-Type on /llms.txt & /llms-full.txt', llmsCt, llms.headers.get('content-type') || 'none')
  const hasHreflang = homeHtml.includes('hreflang="zh-CN"') && homeHtml.includes('hreflang="en"') && homeHtml.includes('hreflang="th"') && homeHtml.includes('hreflang="x-default"')
  add('Technical', 3, 'Multilingual hreflang tags (zh-CN, en, th, x-default)', hasHreflang, hasHreflang ? '4 hreflang tags present' : 'missing')

  // Summary output
  let earned = 0
  let total = 0
  for (const c of checks) {
    total += c.weight
    if (c.pass) earned += c.weight
    console.log(`${c.pass ? '[PASS]' : '[FAIL]'} (${String(c.pass ? c.weight : 0).padStart(2)}/${String(c.weight).padStart(2)}) [${c.category}] ${c.name} -> ${c.detail}`)
  }

  console.log(`\n-----------------------------------------------`)
  console.log(`Composite SEO & GEO Score: ${earned} / ${total}`)
  console.log(`-----------------------------------------------\n`)

  if (earned < total) process.exitCode = 1
}

run().catch((err) => {
  console.error('Audit failed:', err)
  process.exit(1)
})
