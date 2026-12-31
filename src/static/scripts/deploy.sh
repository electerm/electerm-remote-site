#!/bin/sh
# Install the direct-WSS broker from a tested server revision.
set -eu

die() {
  echo "Electerm Remote: $*" >&2
  exit 1
}

deploy() {
  for tool in curl tar docker; do
    command -v "$tool" >/dev/null || die "Install $tool first."
  done
  docker compose version >/dev/null 2>&1 || die "Install the Docker Compose plugin first."
  docker info >/dev/null 2>&1 || die "Check that Docker is running and your user can access it."

  revision=ccaec3cd1d4fafa80c35547e393ae2627e5d8907
  dir="${HOME:?}/electerm-remote-server"
  if [ ! -e "$dir" ]; then
    tmp=$(mktemp -d "$HOME/.electerm-remote.XXXXXX")
    trap 'rm -rf "$tmp"' EXIT
    curl -fsSL "https://codeload.github.com/electerm/electerm-remote-server/tar.gz/$revision" -o "$tmp/server.tar.gz"
    (umask 022 && tar -xzf "$tmp/server.tar.gz" -C "$tmp")
    src="$tmp/electerm-remote-server-$revision"
    echo "$revision" > "$src/.installed-revision"
    chmod 700 "$src"
    mv "$src" "$dir"
  fi

  # Never switch an existing manual or reverse-proxy installation to direct TLS.
  if [ ! -f "$dir/.installed-revision" ] || [ "$(cat "$dir/.installed-revision")" != "$revision" ]; then
    die "Found an existing installation at $dir. Manage it with Docker Compose."
  fi

  cd "$dir"
  # Compose can match another checkout by project name alone.
  export COMPOSE_FILE=compose.yaml
  broker=$(docker compose ps --all --quiet broker)
  if [ -n "$broker" ]; then
    config=$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$broker")
    [ "$config" -ef compose.yaml ] || die "A broker already uses $config. Leaving it unchanged."
  fi

  echo "Starting Electerm Remote in $dir"
  docker compose up --build -d

  # Compose may return before the broker has generated its key and bound WSS.
  attempts=30
  while [ "$attempts" -gt 0 ]; do
    logs=$(docker compose logs --no-color --tail 20 broker)
    fingerprint=$(printf '%s\n' "$logs" | sed -n 's/^.*Server public key fingerprint \(SHA256:.*\)$/\1/p' | tail -n 1)
    if [ -n "$fingerprint" ] && curl -fs --noproxy '*' --max-time 2 http://127.0.0.1:8787/healthz >/dev/null; then
      address=$(docker compose port broker 8443)
      echo "Custom server: <server-ip>:${address##*:}"
      echo "Verify this fingerprint on both desktops: $fingerprint"
      return
    fi
    attempts=$((attempts - 1))
    sleep 1
  done
  die "Broker not ready. Check logs with: cd \"$dir\" && docker compose logs broker"
}

# When piped to sh, start only after the complete function has been received.
deploy
