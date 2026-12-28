#!/usr/bin/env bash
set -euo pipefail

# Bootstrap AZ Exchange on a fresh Ubuntu 22.04/24.04 VM.
# Run as root: bash deploy/ubuntu-vps-setup.sh
# This script intentionally binds the app to localhost only; configure HTTPS
# with a reverse proxy before exposing it publicly.

REPO_URL="https://github.com/abdolahazizlo/empire-exchange-.git"
BRANCH="rebuild/az-exchange-2026-12-28"
APP_DIR="/opt/az-exchange"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this script as root (sudo)." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git openssl ufw

if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  . /etc/os-release
  curl -fsSL "https://download.docker.com/linux/${ID}/gpg" -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi

systemctl enable --now docker

if [[ ! -d "${APP_DIR}/.git" ]]; then
  git clone --branch "${BRANCH}" --single-branch "${REPO_URL}" "${APP_DIR}"
else
  git -C "${APP_DIR}" fetch origin "${BRANCH}"
  git -C "${APP_DIR}" checkout "${BRANCH}"
  git -C "${APP_DIR}" pull --ff-only origin "${BRANCH}"
fi

if [[ ! -f "${APP_DIR}/.env" ]]; then
  install -m 600 /dev/null "${APP_DIR}/.env"
  printf 'ADMIN_API_TOKEN=%s\nHOST_PORT=3000\n' "$(openssl rand -hex 32)" > "${APP_DIR}/.env"
fi
chmod 600 "${APP_DIR}/.env"

# Keep the application private on the VM. Public access must go through HTTPS.
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

cd "${APP_DIR}"
docker compose up -d --build
sleep 3
docker compose ps
curl --fail --silent http://127.0.0.1:3000/api/health
printf '\n\nAZ Exchange container started. App is bound to 127.0.0.1:3000.\n'
printf 'Next: configure a domain and HTTPS reverse proxy (for example Caddy) before public use.\n'
printf 'Admin token is stored in %s/.env; keep it private and back it up securely.\n' "${APP_DIR}"
