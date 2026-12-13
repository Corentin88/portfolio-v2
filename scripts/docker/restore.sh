#!/usr/bin/env bash
# Usage : COMPOSE_PROJECT_NAME=portfolio-restore-test bash scripts/docker/restore.sh <sauvegarde>
# Préparer une configuration et un réseau edge dédié nommé <projet>-edge.
set -euo pipefail

compose=(docker compose -f "${PORTFOLIO_COMPOSE_FILE:-compose.production.yaml}")
backup="$(cd -- "${1:?Indiquer le dossier de sauvegarde.}" && pwd)"
project="${COMPOSE_PROJECT_NAME:?Spécifier un projet Compose de restauration isolé.}"
if [[ ! "$project" =~ ^[a-z0-9][a-z0-9_-]*$ || "$project" == portfolio-v2 ]]; then
  echo "Nom de projet de restauration invalide : $project." >&2
  exit 1
fi
if [[ "${PORTFOLIO_EDGE_NETWORK:-}" != "$project-edge" ]]; then
  echo "Réseau edge de restauration attendu : $project-edge." >&2
  exit 1
fi

(
  cd -- "$backup"
  sha256sum -- portfolio_v2.sql.gz media.tar.gz state.tar.gz release.txt | cmp - SHA256SUMS
  gzip -t -- portfolio_v2.sql.gz media.tar.gz state.tar.gz
)

image_id="$(docker image inspect --format '{{.Id}}' "${PORTFOLIO_IMAGE:?Charger l’image sauvegardée.}")"
grep -Fxq -- "image_id=$image_id" "$backup/release.txt" || {
  echo "L'image locale ne correspond pas à la version sauvegardée." >&2
  exit 1
}

exec 9>"/run/lock/portfolio-restore-$project.lock"
flock -n 9

# Compose nomme ces volumes d'après le projet. Même un volume détaché
# pourrait contenir une restauration partielle ou des données à préserver.
existing_containers="$("${compose[@]}" ps -aq)"
existing_volumes="$(docker volume ls -q --filter "label=com.docker.compose.project=$project")"
if [[ -n "$existing_containers" || -n "$existing_volumes" ]]; then
  echo "Le projet de restauration doit être neuf : $project." >&2
  exit 1
fi

"${compose[@]}" up -d --wait --wait-timeout 120 db

gzip -dc -- "$backup/portfolio_v2.sql.gz" | "${compose[@]}" exec -T db sh -ec '
  if [ -n "${MARIADB_ROOT_PASSWORD_FILE:-}" ]; then
    MYSQL_PWD="$(cat "$MARIADB_ROOT_PASSWORD_FILE")"
  else
    MYSQL_PWD="${MARIADB_ROOT_PASSWORD:?Mot de passe racine requis}"
  fi
  export MYSQL_PWD
  exec mariadb -u root --default-character-set=utf8mb4 "${MARIADB_DATABASE:?}"
'

for directory in media state; do
  "${compose[@]}" run --rm -T --no-deps --entrypoint tar portfolio-v2 \
    -xzf - -C "/data/$directory" < "$backup/$directory.tar.gz"
done

"${compose[@]}" up -d --wait --wait-timeout 120 portfolio-v2
