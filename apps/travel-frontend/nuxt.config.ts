import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { defineNuxtConfig } from 'nuxt/config';

const currentDir = dirname(fileURLToPath(import.meta.url));
const libsDir = resolve(currentDir, '../../libs');

// Supabase project origin (REST + Realtime + Storage) — whitelisted in the CSP
// connect-src / img-src. Wildcards kept as a fallback for storage subdomains.
const SUPABASE_ORIGIN = 'https://snqujifbaottvysziysj.supabase.co';

// Content-Security-Policy. 'unsafe-inline' is required for scripts because Nuxt
// injects the inline hydration payload, and for styles because of scoped/inline
// styles; 'unsafe-eval' is intentionally NOT allowed. Fonts come from Google
// Fonts; images may come from Supabase Storage and other https hosts.
// Moyasar payment gateway: Moyasar.js is served from cdn.moyasar.com and talks
// to api.moyasar.com; the 3-D Secure step renders in an iframe hosted on
// api.moyasar.com (and the issuing bank's ACS). These origins are whitelisted
// across script/style/connect/frame/form-action so the hosted form works.
const MOYASAR_CDN = 'https://cdn.moyasar.com';
const MOYASAR_API = 'https://api.moyasar.com';

// Tabby "Pay in 4": the browser is redirected (top-level) to Tabby's hosted
// checkout on checkout.tabby.ai; the Checkout/Payments API calls happen
// server-side against api.tabby.ai. checkout.tabby.ai is also whitelisted for
// script/frame so the optional Tabby promo/installment widget can render.
// Tabby serves its hosted checkout + API from BOTH .ai and .sa (KSA) hosts —
// a created session's web_url points at checkout.tabby.sa. Whitelist both TLDs.
const TABBY_API = 'https://api.tabby.ai https://api.tabby.sa';
const TABBY_CHECKOUT = 'https://checkout.tabby.ai https://checkout.tabby.sa https://*.tabby.sa';

// Google Analytics 4 (gtag.js). The tag itself is served from
// www.googletagmanager.com; hits are POSTed to google-analytics.com (and the
// regional *.analytics.google.com endpoints). Without these entries the CSP
// blocks the script outright and no measurement ever reaches GA.
const GTAG_SRC = 'https://www.googletagmanager.com';
const GA_COLLECT =
  'https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com';

// Tamara BNPL: server-side API calls to api(.|-sandbox.)tamara.co; the browser
// is redirected (top-level) to checkout(.|-sandbox.)tamara.co, and the optional
// promo widget loads from cdn.tamara.co. A single wildcard covers all subdomains
// across both sandbox + production.
const TAMARA = 'https://*.tamara.co';

const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  `form-action 'self' ${MOYASAR_API} ${TABBY_CHECKOUT} ${TAMARA}`,
  "img-src 'self' data: blob: https:",
  "font-src 'self' https://fonts.gstatic.com data:",
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com ${MOYASAR_CDN}`,
  `script-src 'self' 'unsafe-inline' ${MOYASAR_CDN} ${TABBY_CHECKOUT} ${TAMARA} ${GTAG_SRC}`,
  `connect-src 'self' ${SUPABASE_ORIGIN} wss://snqujifbaottvysziysj.supabase.co https://*.supabase.co wss://*.supabase.co ${MOYASAR_API} ${TABBY_API} ${TABBY_CHECKOUT} ${TAMARA} ${GA_COLLECT}`,
  // 3-D Secure challenge iframe (Moyasar + the issuing bank) + Tabby/Tamara HPP/widget.
  `frame-src 'self' ${MOYASAR_API} https://*.moyasar.com ${TABBY_CHECKOUT} https://*.tabby.ai ${TAMARA}`,
  'upgrade-insecure-requests',
].join('; ');

// Security response headers applied to every route (see routeRules below).
const SECURITY_HEADERS = {
  'content-security-policy': CSP,
  'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
  'x-frame-options': 'SAMEORIGIN',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy':
    'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  'x-dns-prefetch-control': 'off',
};

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  workspaceDir: '../../',
  devtools: { enabled: true },
  devServer: {
    host: 'localhost',
    port: 4200,
  },

  // Saudi Women's Travel Agency — Arabic-first (RTL). `dir`/`lang` are set
  // dynamically per locale via useLocaleHead() (see app.vue); the values here
  // are just the SSR default for the Arabic (default) locale.
  app: {
    // Crossfade + subtle lift between routes (CSS in app/assets/css/site.css).
    // Reduced-motion users get an instant swap via the media query there.
    pageTransition: { name: 'page', mode: 'out-in' },
    layoutTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: {
        dir: 'rtl',
        lang: 'ar',
      },
      // NOTE: the domain-verification meta tag is injected at the TOP of <head>
      // by server/plugins/domain-verification.ts (crawlers only read the first
      // chunk of HTML, and app.head renders meta after all component styles).
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '32x32',
          href: '/favicon-32.png',
        },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '512x512',
          href: '/brand/icon-512.png',
        },
        { rel: 'apple-touch-icon', href: '/brand/apple-touch-icon.png' },
        // Preload the LCP hero image so the browser discovers it from the
        // initial HTML (removes the ~570ms LCP "load delay" measured on the
        // first slide of HeroCarousel — /hero/hero-1.webp).
        {
          rel: 'preload',
          as: 'image',
          href: '/hero/hero-1.webp',
          type: 'image/webp',
          fetchpriority: 'high',
        },
        // First-paint splash logo — preload so the brand lockup renders instantly.
        {
          rel: 'preload',
          as: 'image',
          href: '/brand/logo-lockup.png',
          type: 'image/png',
          fetchpriority: 'high',
        },
      ],
    },
  },

  // Long-lived caching for static hero/marketing images (served with
  // `max-age=0, must-revalidate` by default, forcing a revalidation on every
  // repeat visit). These files are content-stable, so cache them for a week.
  routeRules: {
    // Security headers on every response.
    '/**': { headers: { ...SECURITY_HEADERS } },
    '/hero/**': {
      headers: {
        ...SECURITY_HEADERS,
        'cache-control': 'public, max-age=604800, stale-while-revalidate=86400',
      },
    },
    // Same for the other static, content-stable public images (brand marks and
    // trip card art were served with max-age=0, so the splash/header logo was
    // revalidated 3x per page view).
    '/brand/**': {
      headers: {
        ...SECURITY_HEADERS,
        'cache-control': 'public, max-age=604800, stale-while-revalidate=86400',
      },
    },
    '/trips/**': {
      headers: {
        ...SECURITY_HEADERS,
        'cache-control': 'public, max-age=604800, stale-while-revalidate=86400',
      },
    },
    // Self-hosted woff2 files never change under the same name.
    '/fonts/**': {
      headers: {
        ...SECURITY_HEADERS,
        'cache-control': 'public, max-age=31536000, immutable',
      },
    },
  },

  // Self-hosted (node-server) deployments have no CDN in front to compress, so
  // precompress build output (br + gzip). The Vercel preset is unaffected: its
  // CDN already compresses at the edge.
  nitro: {
    compressPublicAssets: process.env.NITRO_PRESET === 'node-server',
  },

  modules: ['@nuxtjs/tailwindcss', '@nuxtjs/supabase', '@nuxtjs/i18n'],

  // Bilingual: Arabic (default, RTL) at "/", English (LTR) under "/en".
  i18n: {
    strategy: 'prefix_except_default',
    defaultLocale: 'ar',
    langDir: 'locales',
    locales: [
      {
        code: 'ar',
        language: 'ar-SA',
        name: 'العربية',
        dir: 'rtl',
        file: 'ar.json',
      },
      {
        code: 'en',
        language: 'en-US',
        name: 'English',
        dir: 'ltr',
        file: 'en.json',
      },
    ],
    detectBrowserLanguage: false,
  },

  // Supabase connection is read from SUPABASE_URL / SUPABASE_KEY (see .env.example).
  // `redirect: false` keeps auth-gating opt-in while we scaffold; enable per-route later.
  supabase: {
    redirect: false,
  },

  // Server-only secrets stay at the top level; only `public.*` is sent to the
  // browser. The Moyasar secret + webhook secret never leave the server.
  runtimeConfig: {
    moyasarSecretKey: process.env.MOYASAR_SECRET_KEY || '',
    moyasarWebhookSecret: process.env.MOYASAR_WEBHOOK_SECRET || '',
    public: {
      moyasarPublishableKey: process.env.MOYASAR_PUBLISHABLE_KEY || '',
      // GA4 measurement ID. Overridable per-environment; the default is the
      // production property so a deploy that forgets the env var still reports.
      gaMeasurementId: process.env.GA_MEASUREMENT_ID || 'G-PCLST8J84N',
    },
  },

  tailwindcss: {
    // Tailwind config + entry CSS live in the app.
    cssPath: '~/assets/css/styles.css',
    configPath: resolve(currentDir, 'tailwind.config.ts'),
  },

  typescript: {
    // Build-time type checking is disabled: the bundled vue-tsc / @vue/language-core
    // currently crashes on vue-router's Volar plugin ("sfc-route-blocks"). Type-check
    // in the IDE (Volar) or via a dedicated step once those versions align.
    typeCheck: false,
    tsConfig: {
      extends: '../../../tsconfig.base.json', // Nuxt copies this string as-is to the `./.nuxt/tsconfig.json`, therefore it needs to be relative to that directory
    },
  },

  imports: {
    autoImport: true,
  },

  css: [
    '~/assets/css/fonts.css',
    '~/assets/css/styles.css',
    '~/assets/css/site.css',
  ],

  // Resolve the Nx workspace libraries by their package names in both the
  // Vite (client) and Nitro (server) builds. These explicit aliases replace the
  // (now-removed) @nx/vite `nxViteTsPaths` plugin, which triggered Nx project-
  // graph / Nx Cloud computation and hung the Vercel build. They mirror the
  // `paths` in tsconfig.base.json, so path resolution is unchanged.
  alias: {
    '@org/shared-ui': resolve(libsDir, 'shared-ui/src/index.ts'),
    '@org/shared-utils': resolve(libsDir, 'shared-utils/src/index.ts'),
    '@org/supabase-client': resolve(libsDir, 'supabase-client/src/index.ts'),
  },
});
