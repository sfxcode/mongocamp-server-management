// Server proxy mode has no login, so there is nothing for the route guards to unlock
const useServerProxy = process.env.MONGOCAMP_USE_SERVER_PROXY === 'true'
// The MongoCamp API runs inside this app's Nitro unless MONGOCAMP_EXTERNAL=true points it at MONGOCAMP_URL
const useExternalServer = process.env.MONGOCAMP_EXTERNAL === 'true'

export default defineNuxtConfig({
  modules: [
    '@sfxcode/nuxt-ui-mongocamp',
    '@nuxt/fonts',
    'evlog/nuxt',
  ],
  $development: {
    runtimeConfig: {
      consoleAdmin: {
        userId: process.env.MONGOCAMP_ADMIN_USER ?? '',
        password: process.env.MONGOCAMP_ADMIN_PASSWORD ?? '',
      },
    },
  },
  ssr: false,
  devtools: { enabled: true },
  app: {
    head: {
      // The mark of AppLogo.vue with fixed colours
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },
  css: ['~/assets/css/main.css'],
  // The administrator that server/plugins/mongocamp-admin.ts creates in the embedded database (server only).
  // Empty in a build, set by NUXT_CONSOLE_ADMIN_USER_ID / NUXT_CONSOLE_ADMIN_PASSWORD when the server starts;
  // in development the .env admin, so sign-in and scripts/shots.mjs work against a fresh database
  runtimeConfig: {
    consoleAdmin: { userId: '', password: '' },
  },
  compatibilityDate: 'latest',
  vite: {
    optimizeDeps: {
      include: [
        '@formkit/addons',
        '@formkit/core',
        '@formkit/i18n',
        '@nuxt/devtools > @vitejs/devtools-kit/client',
        '@nuxt/devtools > @vue/devtools-core',
        '@nuxt/devtools > @vue/devtools-kit',
        '@nuxt/devtools > error-stack-parser-es',
        '@nuxt/devtools > vite-plugin-vue-tracer/client/overlay',
        'tailwindcss/colors',
      ],
    },
  },
  // One wide event per server request, plus the `log` of server/plugins. Only /api/** reaches Nitro code worth
  // logging: the embedded MongoCamp API and the proxy; the SPA shell and assets would only add noise
  evlog: {
    env: { service: 'mongocamp-server-management' },
    include: ['/api/**'],
    // The browser has nothing to report yet, and the MongoCamp API keeps its own error responses
    client: false,
    errorHandler: false,
  },
  fonts: {
    // The families are declared as --font-sans / --font-mono in main.css
    processCSSVariables: true,
    // Only what the console renders: no italics, and English/German need just the Latin subsets
    defaults: {
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
    },
  },
  // No /de prefix: the /secured/** route guards below match on the plain path
  i18n: {
    strategy: 'no_prefix',
    // The console's own strings (namespace serverManagement); the module registers its own
    locales: [
      { code: 'en', name: 'English', file: 'en.json' },
      { code: 'de', name: 'Deutsch', file: 'de.json' },
    ],
  },
  // Embedded: the MongoCamp API at /api/mongocamp-server, on the MongoDB of CONNECTION_HOST / CONNECTION_PORT
  // (default localhost:27017) or NUXT_MONGOCAMP_SERVER_CONNECTION_URI
  mongocamp: {
    url: useExternalServer ? process.env.MONGOCAMP_URL : '',
    server: {
      enabled: !useExternalServer,
      config: { CONNECTION_DATABASE: process.env.CONNECTION_DATABASE ?? 'mongocamp' },
    },
    // Server proxy mode only; stays on the server
    apiKey: process.env.MONGOCAMP_API_KEY,
    paginationSize: 1000,
    tokenRefreshInterval: 60 * 1000,
    refreshToken: true,
  },
  nuxtUiMongocamp: {
    useGlobalAuthMiddleware: !useServerProxy,
    notAllowedPath: '/',
    managerRoles: ['manager'],
    securedRouteParts: ['/secured/**'],
    adminRouteParts: ['/secured/admin/**'],
    useServerProxy,
  },
})
