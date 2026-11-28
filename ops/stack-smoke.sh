#!/usr/bin/env bash
# End-to-end smoke test of the real Docker stack (web -> Laravel -> PostgreSQL).
# Destroys its volumes on exit: run it in CI or on a disposable machine only.
set -euo pipefail

cd "$(dirname "$0")/.."

[ -e .env ] && { echo "Refusing to run: .env already exists." >&2; exit 1; }

WEB="http://127.0.0.1:3000"
EMAIL="smoke@example.test"
PASSWORD="$(openssl rand -hex 16)"
compose() { docker compose --env-file .env -f infra/docker-compose.yml "$@"; }

sed -e "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32)|" \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env.example > .env

cleanup() {
  status=$?
  [ "$status" -eq 0 ] || compose logs --no-color --tail 100 || true
  compose down -v --remove-orphans || true
  rm -f .env
  exit "$status"
}
trap cleanup EXIT

step() { echo "==> $*"; }
expect() { grep -qF -- "$2" <<<"$1" || { echo "Expected to find: $2" >&2; echo "$1" | head -c 2000 >&2; exit 1; }; }

step "Build and start"
compose up -d --build --wait --wait-timeout 300

step "Migrate, seed and create the first super-admin"
compose exec -T api php artisan migrate --force
compose exec -T api php artisan db:seed --force
printf '%s\n%s\n' "$PASSWORD" "$PASSWORD" | compose exec -T api php artisan nds:create-super-admin "$EMAIL"

step "Sign in through the web BFF"
token="$(curl -fsS -D - -o /dev/null -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" "$WEB/api/auth/login" \
  | tr -d '\r' | sed -n 's/^set-cookie: nds_admin_session=\([^;]*\);.*/\1/Ip')"
[ -n "$token" ] || { echo "No session cookie returned." >&2; exit 1; }
admin() { curl -fsS -H "Cookie: nds_admin_session=$token" -H 'Content-Type: application/json' -H 'Accept: application/json' "$@"; }

step "Create and publish the home page"
created="$(admin -d '{"slug":"home","market_scope":["sa","eg"],"translations":{
  "ar":{"title":"عنوان اختبار التكامل","summary":"ملخص اختبار"},
  "en":{"title":"Integration smoke title","summary":"Smoke summary"}}}' "$WEB/api/admin/pages")"
id="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["id"])' <<<"$created")"
for action in submit-review approve publish; do
  admin -X POST "$WEB/api/admin/pages/$id/$action" >/dev/null
done

step "Published content is rendered in all four variants"
for path in sa/ar sa/en eg/ar eg/en; do
  title="Integration smoke title"
  [ "${path#*/}" = "ar" ] && title="عنوان اختبار التكامل"
  expect "$(curl -fsS "$WEB/$path")" "$title"
done
expect "$(curl -fsS "$WEB/sitemap.xml")" "/sa/ar/request-proposal"

step "A website inquiry reaches the leads inbox"
curl -fsS -H 'Content-Type: application/json' -d '{"name":"Smoke Visitor","email":"visitor@example.test",
  "market":"sa","locale":"en","message":"Integration smoke inquiry.","consent":true}' "$WEB/api/contact" >/dev/null
expect "$(admin "$WEB/api/admin/leads")" "visitor@example.test"

step "Media upload is stored and served"
printf 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' | base64 -d > /tmp/smoke.png
upload="$(curl -fsS -H "Cookie: nds_admin_session=$token" -H 'Accept: application/json' -F 'file=@/tmp/smoke.png;type=image/png' "$WEB/api/admin/media")"
expect "$upload" "smoke"
url="$(python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("data",d).get("url",""))' <<<"$upload")"
[ -n "$url" ] || { echo "Upload response has no file URL." >&2; echo "$upload" >&2; exit 1; }
curl -fsS -o /dev/null "$url"

step "A featured image appears on the published service page"
media_id="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["id"])' <<<"$upload")"
service="$(admin -d "{\"kind\":\"service\",\"slug\":\"smoke-service\",\"market_scope\":[\"sa\"],\"featured_media_id\":$media_id,\"translations\":{
  \"ar\":{\"title\":\"خدمة اختبار\",\"summary\":\"ملخص\"},
  \"en\":{\"title\":\"Smoke service\",\"summary\":\"Summary\"}}}" "$WEB/api/admin/content")"
service_id="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["id"])' <<<"$service")"
for action in submit-review approve publish; do
  admin -X POST "$WEB/api/admin/content/$service_id/$action" >/dev/null
done
expect "$(curl -fsS "$WEB/sa/en/services/smoke-service")" "src=\"$url\""

step "Two-step verification protects the next sign-in"
secret="$(admin -d "{\"password\":\"$PASSWORD\"}" "$WEB/api/auth/mfa/setup" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["secret"])')"
totp() {
  python3 -c 'import base64,hashlib,hmac,struct,sys,time
h=hmac.new(base64.b32decode(sys.argv[1]),struct.pack(">Q",int(time.time())//30),hashlib.sha1).digest()
o=h[19]&15; print("%06d"%((struct.unpack(">I",h[o:o+4])[0]&0x7fffffff)%1000000))' "$1"
}
recovery="$(admin -d "{\"code\":\"$(totp "$secret")\"}" "$WEB/api/auth/mfa/confirm" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["recovery_codes"][0])')"
login_status() {
  curl -sS -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d "$1" "$WEB/api/auth/login"
}
[ "$(login_status "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")" = "401" ] || { echo "Password alone signed in." >&2; exit 1; }
[ "$(login_status "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"otp\":\"$recovery\"}")" = "200" ] || { echo "Recovery code was refused." >&2; exit 1; }

step "Stack smoke test passed"
