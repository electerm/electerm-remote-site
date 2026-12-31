# Electerm Remote homepage

[remote.electerm.org](https://remote.electerm.org/) introduces Electerm Remote in Chinese and English. It includes download links and connection guides for the official service, LAN and self-hosted servers.

The page reads the [public status feed](https://remote-status.electerm.org/api/status) every 30 seconds while visible. Invitations and passwords stay in the desktop apps.

## Self-host Electerm Remote

On a Linux server with `curl`, `tar`, Docker and the Docker Compose plugin, allow TCP port `8443` from both desktops and keep `8787` private. Review [deploy.sh](https://remote.electerm.org/scripts/deploy.sh), then run this command over SSH as a user with Docker access.

```sh
curl -fsSL https://remote.electerm.org/scripts/deploy.sh | sh
```

The installer downloads a pinned revision of [Electerm Remote Server](https://github.com/electerm/electerm-remote-server#self-host-with-docker-compose) into `~/electerm-remote-server` and starts it with Docker Compose. It prints the port and public key fingerprint once the broker is ready. No domain or reverse proxy is needed.

In **Settings → Electerm Remote → Custom server**, enter your server’s IPv4 address and port, for example `203.0.113.10:8443`. Verify the full fingerprint on both desktops against the SSH output before trusting the server.

Rerunning the command for the same revision reuses the installed files and the `broker-identity` volume. For an existing manual install or a different revision, follow the server guide. To stop the broker, run `cd ~/electerm-remote-server && docker compose down`. Keep the volume to preserve the fingerprint.

## Development

Use Node.js 24 and run `npm ci`, then `npm test` and `npm run build`. The build inlines the script and stylesheet, generates the script hash for the content security policy and prepares a static Cloudflare Worker. Open `public/index.html` directly or use `npm run dev` with Python 3 at http://127.0.0.1:8788. Rebuild after editing files under `src/`.

## Static files

Put files in `src/static/` and run `npm run build`. Each build recreates `public/` and preserves the directory structure. For example, `src/static/scripts/deploy.sh` becomes `public/scripts/deploy.sh` and is available at [https://remote.electerm.org/scripts/deploy.sh](https://remote.electerm.org/scripts/deploy.sh) after deployment.

The build automatically generates one shared route per top-level folder, such as `/scripts/*` or `/images/*`. Files at the root, such as `robots.txt`, get exact routes automatically. You can add or remove files without editing the route configuration.

The build skips hidden files and directories except `.well-known`, and rejects symlinks. Keep the top-level names `api`, `v1`, `admin` and `healthz` free for the broker. The site reserves `index.html`, `_headers` and `_redirects` at the root.

## Site structure

The site follows [electerm.org](https://github.com/electerm/electerm.org) and builds without a checkout of the main website.

- `src/views/index.pug` assembles the sections under `src/views/parts/`.
- `src/css/home.styl` imports the component styles. SVGs live in `src/static/images/`. The header and favicon use [the main site logo](https://electerm.org/apple-touch-icon.png) directly.
- `src/data/zh-cn.json` and `src/data/en.json` contain the page and guide copy. The initial HTML uses Chinese. Keep the keys in sync.
- `src/data/links.js` mirrors the three link categories from the main site's `bin/data.js`. Use absolute URLs for resources on electerm.org.
- `src/js/pages/home.js` bundles the modules under `src/js/parts/` with esbuild.

Google Analytics and EthicalAds load only at https://remote.electerm.org/. The page shares the main site's measurement ID and publisher. The ad slot stays hidden until filled. Test analytics and ads using intercepted requests to avoid sending test events or impressions.

## Homepage deployment

GitHub Actions builds and tests pull requests. Pushes to main and manual runs on main deploy the tested output using the organization's CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID secrets.

Keep the generated Worker routes on the existing proxied DNS record. Avoid a hostname-wide wildcard (`remote.electerm.org/*`) or a Worker Custom Domain. The [broker](https://github.com/electerm/electerm-remote-server) must continue handling WebSocket upgrades on `/v1` and the JSON API on `/api/status` directly. The [status site](https://github.com/electerm/electerm-remote-status) deploys separately.

When updating the pinned server revision in [the installer](./src/static/scripts/deploy.sh), check the Compose service name, ports and startup fingerprint output against the new release.

[Cloudflare matches the whole URL](https://developers.cloudflare.com/workers/configuration/routing/routes/#matching-behavior), so query strings bypass exact routes. For the homepage, use the canonical URL or a fragment such as [#guide](https://remote.electerm.org/#guide).

To roll back the site and installer, redeploy a known good revision. To restore the previous origin behavior, remove only this Worker's routes. Leave DNS and the broker running.
