#!/usr/bin/env bash
# L'entrypoint MariaDB exécute ce fichier à la création du volume.
(
  set -euo pipefail
  runtime_user="${PORTFOLIO_RUNTIME_DB_USER:?Identifiant applicatif requis}"
  runtime_password="${PORTFOLIO_RUNTIME_DB_PASSWORD:?Mot de passe applicatif requis}"
  [[ "$runtime_user" =~ ^[a-zA-Z0-9_]+$ && "$runtime_user" != root && "$runtime_user" != "${MARIADB_USER:?Compte de migration requis}" ]]
  [[ "${MARIADB_DATABASE:?Nom de base requis}" =~ ^[a-zA-Z0-9_]+$ ]]

  # Dans un GRANT au niveau base, un underscore est un joker sans échappement.
  grant_database="${MARIADB_DATABASE//_/\\_}"
  quoted_password="${runtime_password//\'/\'\'}"
  MYSQL_PWD="${MARIADB_ROOT_PASSWORD:?Mot de passe racine requis}" \
    mariadb --protocol=socket -u root <<SQL
SET SESSION sql_mode = 'NO_BACKSLASH_ESCAPES';
CREATE USER '$runtime_user'@'%' IDENTIFIED BY '$quoted_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON \`$grant_database\`.* TO '$runtime_user'@'%';
SQL
)
