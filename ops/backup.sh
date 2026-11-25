#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${ROOT_DIR}/infra/docker-compose.yml"
ENV_FILE="${ENV_FILE:-${ROOT_DIR}/.env}"
BACKUP_DIR="${BACKUP_DIR:-${ROOT_DIR}/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TMP_DIR="$(mktemp -d)"
ARCHIVE="${BACKUP_DIR}/nds-tech-${STAMP}.tar.gz"

cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

compose() {
  docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" "$@"
}

for service in postgres api; do
  if ! compose ps --status running --services | grep -qx "${service}"; then
    printf 'Required service is not running: %s\n' "${service}" >&2
    exit 1
  fi
done

printf 'Creating PostgreSQL backup...\n'
compose exec -T postgres sh -ec 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "${TMP_DIR}/database.dump"

printf 'Creating uploaded-media backup...\n'
compose exec -T api tar -czf - -C /var/www/html/storage/app/public . > "${TMP_DIR}/media.tar.gz"

tar -czf "${ARCHIVE}" -C "${TMP_DIR}" database.dump media.tar.gz
chmod 600 "${ARCHIVE}"
(
  cd "${BACKUP_DIR}"
  sha256sum "$(basename "${ARCHIVE}")" > "$(basename "${ARCHIVE}").sha256"
  chmod 600 "$(basename "${ARCHIVE}").sha256"
)

printf 'Backup created: %s\n' "${ARCHIVE}"
printf 'SHA-256: '
sha256sum "${ARCHIVE}"
