---
name: seo-geo-audit
description: Technical SEO and Generative Engine Optimization (GEO) workflow for Role (https://role.wedstory.top), targeting character face/hair customization, AI character turnaround sheet generator, expression sheets, pose sheets, and complete character design sheets.
---

# Role — SEO & GEO Optimization Skill

This workspace skill encodes the technical SEO & GEO (Generative Engine Optimization) verification standard adapted from open-source GitHub agent skills (`geo-seo-claude`, `claude-seo`, `geo-audit-skill`).

## 1. Core Brand & Target Keywords

- **Brand Name**: `Role` (`https://role.wedstory.top`)
- **Primary Keywords**: `设置角色图的脸`、`发型`、`AI角色三视图生成器`、`上传角色图或输入描述`、`人物三视图`、`表情表`、`姿势表`、`完整角色设定`

## 2. Automated Verification Command

```bash
pnpm audit:seo
# or against a custom URL:
node scripts/audit-seo-geo.mjs https://role.wedstory.top
```

## 3. Maintained SEO & GEO Assets

| File | Purpose |
| :--- | :--- |
| `robots.txt` | Explicit allow rules for 14+ AI search/retrieval bots (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Baiduspider`, `Bytespider`), `/api/` disallow, canonical `Sitemap`. |
| `sitemap.xml` | Canonical XML sitemap covering all 8 public routes with multilingual `hreflang` annotations (`zh-CN`, `en`, `th`, `x-default`). |
| `llms.txt` & `llms-full.txt` | AI-native Markdown site index and comprehensive factual knowledge base for ChatGPT Search, Perplexity, Claude, Gemini, DeepSeek, and Kimi. |
| `site.webmanifest` | Web application metadata (`Role`) and theme color declaration. |
| `src/lib/seo.ts` | Client-side dynamic `<title>`, `<meta description>`, `og:*`, `twitter:*`, `canonical`, and `hreflang` synchronization per route and language. |
| `scripts/generate-seo-pages.mjs` | Build-time prerenderer hooked into `pnpm build` emitting route-specific static HTML (`dist/<route>/index.html`) with unique metadata, Schema.org `@graph` JSON-LD, and crawler-readable semantic HTML. |
| `src/components/layout/AppFooter.tsx` | Semantic global `<footer>` for `Role` with internal navigation, engine compatibility badges, AI discovery links, licensing notice, and browser-local privacy disclosure. |
