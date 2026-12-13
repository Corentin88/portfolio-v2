#!/usr/bin/env bash
# Usage : bash scripts/docker/backup.sh /chemin/absolu/des/sauvegardes
# Les paramètres d'interpolation Compose sont fournis par l'exploitant.
set -euo pipefail
umask 077

compose=(docker compose -f "${PORTFOLIO_COMPOSE_FILE:-compose.production.yaml}")
destination="${1:?Indiquer le répertoire des sauvegardes.}"
mkdir -p -- "$destination"
exec 9>"$destination/.portfolio-backup.lock"
flock -n 9

app_id="$("${compose[@]}" ps --status running -q portfolio-v2)"
test -n "$app_id" || { echo "Application active introuvable." >&2; exit 1; }
db_id="$("${compose[@]}" ps --status running -q db)"
test -n "$db_id" || { echo "MariaDB active introuvable." >&2; exit 1; }
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
final="$destination/$stamp"
test ! -e "$final"
staging="$(mktemp -d "$destination/.portfolio-$stamp.XXXXXX")"
restart_app=0

finish() {
  local status=$?
  if ((restart_app)); then
    "${compose[@]}" start --wait --wait-timeout 120 portfolio-v2 >&2 || status=1
  fi
  if ((status)); then
    echo "Sauvegarde en échec. Dossier partiel : $staging" >&2
  fi
  exit "$status"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

restart_app=1
"${compose[@]}" stop portfolio-v2

docker inspect --format 'image={{.Config.Image}}{{println}}image_id={{.Image}}' "$app_id" > "$staging/release.txt"
docker inspect --format 'db_image={{.Config.Image}}{{println}}db_image_id={{.Image}}' "$db_id" >> "$staging/release.txt"
"${compose[@]}" exec -T db sh -ec '
  if [ -n "${MARIADB_ROOT_PASSWORD_FILE:-}" ]; then
    MYSQL_PWD="$(cat "$MARIADB_ROOT_PASSWORD_FILE")"
  else
    MYSQL_PWD="${MARIADB_ROOT_PASSWORD:?Mot de passe racine requis}"
  fi
  export MYSQL_PWD
  exec mariadb-dump -u root --single-transaction --quick --no-tablespaces \
    --routines --events --triggers --default-character-set=utf8mb4 "${MARIADB_DATABASE:?}"
' | gzip -c > "$staging/portfolio_v2.sql.gz"

docker cp "$app_id:/data/media/." - | gzip -c > "$staging/media.tar.gz"
docker cp "$app_id:/data/state/." - | gzip -c > "$staging/state.tar.gz"

"${compose[@]}" start --wait --wait-timeout 120 portfolio-v2
restart_app=0
(
  cd -- "$staging"
  gzip -t -- portfolio_v2.sql.gz media.tar.gz state.tar.gz
  sha256sum -- portfolio_v2.sql.gz media.tar.gz state.tar.gz release.txt > SHA256SUMS
)
mv -T -- "$staging" "$final"
echo "$final"
