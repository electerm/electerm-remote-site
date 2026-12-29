# Electerm Remote homepage

[remote.electerm.org](https://remote.electerm.org/) introduces Electerm Remote in Chinese and English. It includes download links and connection guides for the official service, LAN and self-hosted servers.

The page reads the [public status feed](https://remote-status.electerm.org/api/status) every 30 seconds while visible. Invitations and passwords stay in the desktop apps.

## Development

Use Node.js 24 and run `npm ci`, then `npm test` and `npm run build`. The build inlines the script and stylesheet, generates the script hash for the content security policy and prepares a static Cloudflare Worker. Open `dist/index.html` directly or use `npm run dev` with Python 3 at http://127.0.0.1:8788. Rebuild after editing files under `src/`.

## Site structure

The site follows [electerm.org](https://github.com/electerm/electerm.org) and builds without a checkout of the main website.

- `src/views/index.pug` assembles the sections under `src/views/parts/`.
- `src/css/home.styl` imports the component styles. SVGs live in `src/static/`. The header and favicon use [the main site logo](https://electerm.org/apple-touch-icon.png) directly.
- `src/data/zh-cn.json` and `src/data/en.json` contain the page and guide copy. The initial HTML uses Chinese. Keep the keys in sync.
- `src/data/links.js` mirrors the three link categories from the main site's `bin/data.js`. Use absolute URLs for resources on electerm.org.
- `src/js/pages/home.js` bundles the modules under `src/js/parts/` with esbuild.

Google Analytics and EthicalAds load only at https://remote.electerm.org/. The page shares the main site's measurement ID and publisher. The ad slot stays hidden until filled. Test analytics and ads using intercepted requests to avoid sending test events or impressions.

## Deployment

GitHub Actions builds and tests pull requests. Pushes to main and manual runs on main deploy the tested output using the organization's CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID secrets.

Keep the exact Worker route `remote.electerm.org/` on the existing proxied DNS record. Never use a wildcard or attach this hostname as a Worker Custom Domain. The [broker](https://github.com/electerm/electerm-remote-server) must continue handling WebSocket upgrades on `/v1` and the JSON API on `/api/status` directly. The [status site](https://github.com/electerm/electerm-remote-status) deploys separately.

[Cloudflare matches the whole URL](https://developers.cloudflare.com/workers/configuration/routing/routes/#matching-behavior), so a query string bypasses the homepage. Use the canonical URL or a fragment such as [#guide](https://remote.electerm.org/#guide).

To roll back the page, redeploy a known good revision. To restore the previous origin behavior, remove only the exact homepage route from this Worker. Leave DNS and the broker running.
