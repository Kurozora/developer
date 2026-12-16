import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.resolve(__dirname, '../public')

function createStaticDirRewriteMiddleware() {
  return (
    req: { url?: string },
    res: { statusCode?: number; setHeader?: (k: string, v: string) => void; end?: () => void },
    next: () => void,
  ) => {
    if (!req.url) return next()
    const [pathname, query] = req.url.split('?')
    if (
      pathname.startsWith('/dokka-kotlin') ||
      pathname.startsWith('/sdk-swift/documentation/')
    ) {
      const cleanPath = pathname.replace(/\/+$/, '')
      const candidate = path.join(PUBLIC_DIR, cleanPath.slice(1), 'index.html')
      if (fs.existsSync(candidate)) {
        // Dokka uses relative asset paths (styles/..., scripts/...), so a trailing slash is required.
        if (pathname.startsWith('/dokka-kotlin') && !pathname.endsWith('/')) {
          res.statusCode = 302
          res.setHeader?.('Location', `${cleanPath}/${query ? `?${query}` : ''}`)
          res.end?.()
          return
        }
        req.url = `${cleanPath}/index.html${query ? `?${query}` : ''}`
      }
    }
    next()
  }
}

const SITE_URL = 'https://developer.kurozora.app'
const DEFAULT_OG_IMAGE = '/sdk-swift/developer-og.jpg'

const resourcesSidebar = [
  {
    text: 'Resources',
    items: [
      { text: 'Changelog', link: '/changelog' },
      { text: 'Contributing', link: '/contributing' },
      { text: 'Community', link: '/community' },
    ],
  },
]

export default defineConfig({
  title: 'Kurozora Developer',
  description: 'Official developer documentation for the Kurozora platform — API, SDKs, and integration guides.',

  cleanUrls: true,
  lastUpdated: true,

  sitemap: {
    hostname: SITE_URL,
  },

  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    ['meta', { name: 'theme-color', content: '#FF9300' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Kurozora Developer' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],

  transformHead({ pageData, title, description, siteConfig }) {
    const relativePath = pageData.relativePath
      .replace(/(^|\/)index\.md$/, '$1')
      .replace(/\.md$/, '')
    const canonicalUrl = `${SITE_URL}/${relativePath}`
    const pageTitle = title || siteConfig.site.title
    const pageDescription = description || siteConfig.site.description
    const rawImage = typeof pageData.frontmatter.image === 'string'
      ? pageData.frontmatter.image
      : DEFAULT_OG_IMAGE
    const imageUrl = rawImage.startsWith('http')
      ? rawImage
      : `${SITE_URL}${rawImage.startsWith('/') ? rawImage : `/${rawImage}`}`

    return [
      ['link', { rel: 'canonical', href: canonicalUrl }],
      ['meta', { property: 'og:title', content: pageTitle }],
      ['meta', { property: 'og:description', content: pageDescription }],
      ['meta', { property: 'og:url', content: canonicalUrl }],
      ['meta', { property: 'og:image', content: imageUrl }],
      ['meta', { name: 'twitter:title', content: pageTitle }],
      ['meta', { name: 'twitter:description', content: pageDescription }],
      ['meta', { name: 'twitter:image', content: imageUrl }],
    ]
  },

  themeConfig: {
    logo: '/KurozoraKit.png',
    siteTitle: 'Kurozora Developer',

    outline: {
      level: [2, 3],
    },

    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '^/guide/' },
      {
        text: 'API',
        activeMatch: '^/api/',
        items: [
          { text: 'Overview', link: '/api/' },
          { text: 'Authentication', link: '/api/authentication' },
          { text: 'Endpoints', link: '/api/endpoints' },
          {
            text: 'Full Reference',
            link: 'https://api.kurozora.app/v1/',
            target: '_blank',
          },
        ],
      },
      {
        text: 'SDKs',
        activeMatch: '^/sdk-',
        items: [
          { text: 'KurozoraKit (Swift)', link: '/sdk-swift/' },
          { text: 'KurozoraKit (Kotlin)', link: '/sdk-kotlin/' },
        ],
      },
      {
        text: 'Resources',
        activeMatch: '^/(changelog|contributing|community)',
        items: [
          { text: 'Changelog', link: '/changelog' },
          { text: 'Contributing', link: '/contributing' },
          { text: 'Community', link: '/community' },
        ],
      },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'Architecture Overview', link: '/guide/architecture' },
            { text: 'Platform Support', link: '/guide/platforms' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'Kurozora API',
          items: [
            { text: 'Overview', link: '/api/' },
            { text: 'Authentication', link: '/api/authentication' },
            { text: 'Endpoints', link: '/api/endpoints' },
            { text: 'Pagination', link: '/api/pagination' },
            { text: 'Rate Limiting', link: '/api/rate-limiting' },
            { text: 'Error Handling', link: '/api/errors' },
          ],
        },
      ],
      '/sdk-swift/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Overview', link: '/sdk-swift/' },
            { text: 'Installation', link: '/sdk-swift/installation' },
            { text: 'Quick Start', link: '/sdk-swift/quickstart' },
            { text: 'Configuration', link: '/sdk-swift/configuration' },
          ],
        },
        {
          text: 'Core Features',
          items: [
            { text: 'Authentication', link: '/sdk-swift/authentication' },
            { text: 'Making Requests', link: '/sdk-swift/requests' },
            { text: 'Error Handling', link: '/sdk-swift/error-handling' },
          ],
        },
        {
          text: 'Content & Library',
          items: [
            { text: 'Search & Filtering', link: '/sdk-swift/search' },
            { text: 'Library Management', link: '/sdk-swift/library' },
            { text: 'Ratings & Reviews', link: '/sdk-swift/reviews' },
            { text: 'Watch Status & Reminders', link: '/sdk-swift/watch-status' },
          ],
        },
        {
          text: 'Social & Real-time',
          items: [
            { text: 'Feed & Social', link: '/sdk-swift/feed' },
            { text: 'Users & Moderation', link: '/sdk-swift/users-moderation' },
            { text: 'Real-time Events', link: '/sdk-swift/realtime' },
          ],
        },
        {
          text: 'Guides',
          items: [
            { text: 'Migration Guide (v1 → v2)', link: '/sdk-swift/migration-v2' },
            { text: 'Best Practices', link: '/sdk-swift/best-practices' },
          ],
        },
        {
          text: 'Reference',
          items: [
            {
              text: 'Full API Reference (DocC)',
              link: '/sdk-swift/documentation',
            },
          ],
        },
      ],
      '/sdk-kotlin/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Overview', link: '/sdk-kotlin/' },
            { text: 'Installation', link: '/sdk-kotlin/installation' },
            { text: 'Quick Start', link: '/sdk-kotlin/quickstart' },
            { text: 'Configuration', link: '/sdk-kotlin/configuration' },
          ],
        },
        {
          text: 'Core Concepts',
          items: [
            { text: 'Architecture', link: '/sdk-kotlin/architecture' },
            { text: 'Builder Pattern', link: '/sdk-kotlin/builder-pattern' },
            { text: 'Platform Configuration', link: '/sdk-kotlin/platform' },
          ],
        },
        {
          text: 'Features',
          items: [
            { text: 'Making API Calls', link: '/sdk-kotlin/api-calls' },
            { text: 'Authentication', link: '/sdk-kotlin/authentication' },
            { text: 'Result Handling', link: '/sdk-kotlin/result-handling' },
            { text: 'Error Handling', link: '/sdk-kotlin/error-handling' },
            { text: 'Logging & Diagnostics', link: '/sdk-kotlin/logging' },
          ],
        },
        {
          text: 'Content & Library',
          items: [
            { text: 'Search & Filtering', link: '/sdk-kotlin/search' },
            { text: 'Library System', link: '/sdk-kotlin/library' },
            { text: 'Charts & Parental Guide', link: '/sdk-kotlin/charts-parental-guide' },
          ],
        },
        {
          text: 'Social & Real-time',
          items: [
            { text: 'Feed & Social', link: '/sdk-kotlin/feed' },
            { text: 'Real-time Events', link: '/sdk-kotlin/realtime' },
          ],
        },
        {
          text: 'Guides',
          items: [
            { text: 'Mock Mode & Testing', link: '/sdk-kotlin/mock-mode' },
            { text: 'Migration Guide (v1 → v2)', link: '/sdk-kotlin/migration-v2' },
            { text: 'Best Practices', link: '/sdk-kotlin/best-practices' },
          ],
        },
        {
          text: 'Reference',
          items: [
            {
              text: 'Full API Reference (Dokka)',
              link: '/dokka-kotlin/index.html',
              target: '_blank',
            },
          ],
        },
      ],
      '/changelog': resourcesSidebar,
      '/contributing': resourcesSidebar,
      '/community': resourcesSidebar,
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/Kurozora' },
      { icon: 'x', link: 'https://x.com/Kurozora' },
      { icon: 'discord', link: 'https://discord.gg/IijDhE6' },
    ],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2018-present Kurozora',
    },

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://github.com/Kurozora/developer/edit/master/docs/:path',
      text: 'Edit this page on GitHub',
    },

    lastUpdated: {
      text: 'Last updated',
    },
  },

  vite: {
    plugins: [
      {
        name: 'serve-public-subdirectories',
        configureServer(server) {
          server.middlewares.use(createStaticDirRewriteMiddleware())
        },
        configurePreviewServer(server) {
          server.middlewares.use(createStaticDirRewriteMiddleware())
        },
      },
    ],
  },

  markdown: {
    theme: {
      light: 'github-light',
      dark: 'github-dark',
    },
    lineNumbers: true,
  },
})
