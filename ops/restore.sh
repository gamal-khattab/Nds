#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${ROOT_DIR}/infra/docker-compose.yml"
ENV_FILE="${ENV_FILE:-${ROOT_DIR}/.env}"
ARCHIVE="${1:-}"
CONFIRM="${2:-}"
TMP_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

fail() {
  printf 'Restore aborted: %s\n' "$1" >&2
  exit 1
}

if [[ -z "${ARCHIVE}" || "${CONFIRM}" != "--confirm" || $# -ne 2 ]]; then
  printf 'Usage: %s <backup-archive.tar.gz> --confirm\n' "$0" >&2
  printf 'WARNING: this operation replaces database objects and uploaded media in the selected targets.\n' >&2
  exit 2
fi

[[ -f "${ARCHIVE}" ]] || fail "Backup archive not found: ${ARCHIVE}"
[[ -f "${ARCHIVE}.sha256" ]] || fail "SHA-256 sidecar not found: ${ARCHIVE}.sha256"
[[ -f "${ENV_FILE}" ]] || fail "Compose environment file not found: ${ENV_FILE}"

(
  cd "$(dirname "${ARCHIVE}")"
  sha256sum --check "$(basename "${ARCHIVE}").sha256"
)

mapfile -t ARCHIVE_ENTRIES < <(tar -tzf "${ARCHIVE}")
[[ "${#ARCHIVE_ENTRIES[@]}" -eq 2 ]] || fail "Unexpected backup archive structure."
[[ "${ARCHIVE_ENTRIES[0]}" == "database.dump" && "${ARCHIVE_ENTRIES[1]}" == "media.tar.gz" ]] \
  || fail "Backup archive must contain only database.dump and media.tar.gz."

tar -xzf "${ARCHIVE}" -C "${TMP_DIR}" --no-same-owner --no-same-permissions
[[ -s "${TMP_DIR}/database.dump" ]] || fail "Database dump is missing or empty."
[[ -s "${TMP_DIR}/media.tar.gz" ]] || fail "Media archive is missing or empty."

compose() {
  docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" "$@"
}

for service in postgres api; do
  if ! compose ps --status running --services | grep -qx "${service}"; then
    fail "Required service is not running: ${service}"
  fi
done

RESTORE_DATABASE="${RESTORE_DATABASE:-}"
if [[ -z "${RESTORE_DATABASE}" ]]; then
  RESTORE_DATABASE="$(compose exec -T postgres sh -ec 'printf "%s" "$POSTGRES_DB"')"
fi
[[ "${RESTORE_DATABASE}" =~ ^[A-Za-z0-9_]+$ ]] || fail "Invalid RESTORE_DATABASE name."

RESTORE_MEDIA_PATH="${RESTORE_MEDIA_PATH:-/var/www/html/storage/app/public}"
case "${RESTORE_MEDIA_PATH}" in
  /var/www/html/storage/app/*) ;;
  *) fail "RESTORE_MEDIA_PATH must be inside /var/www/html/storage/app/." ;;
esac

printf 'Restoring PostgreSQL objects into database: %s\n' "${RESTORE_DATABASE}"
compose exec -T postgres sh -ec \
  'pg_restore --clean --if-exists --no-owner --no-privileges -U "$POSTGRES_USER" -d "$1"' \
  sh "${RESTORE_DATABASE}" < "${TMP_DIR}/database.dump"

migration_count="$(compose exec -T postgres sh -ec \
  'psql -U "$POSTGRES_USER" -d "$1" -tAc "SELECT COUNT(*) FROM migrations"' \
  sh "${RESTORE_DATABASE}")"
[[ "${migration_count//[[:space:]]/}" =~ ^[0-9]+$ ]] || fail "Could not verify restored migration records."
(( migration_count > 0 )) || fail "Restored database contains no migration records."

printf 'Restoring uploaded media into: %s\n' "${RESTORE_MEDIA_PATH}"
compose exec -T api sh -ec '
  target="$1"
  mkdir -p "$target"
  find "$target" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
  tar -xzf - -C "$target"
' sh "${RESTORE_MEDIA_PATH}" < "${TMP_DIR}/media.tar.gz"

printf 'Restore completed. Database migration records: %s\n' "${migration_count}"
