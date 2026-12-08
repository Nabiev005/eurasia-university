#!/usr/bin/env bash
# PostgreSQL базасынын резервдик көчүрмөсү (pg_dump → gzip).
#
#   DATABASE_URL=postgresql://... ./scripts/backup-db.sh
#
# Өзгөрмөлөр:
#   DATABASE_URL   — милдеттүү
#   BACKUP_DIR     — көчүрмөлөр сакталчу папка (демейки: ./backups)
#   BACKUP_KEEP    — канча акыркы көчүрмө сакталат (демейки: 14)
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  if [[ -f "$(dirname "$0")/../.env" ]]; then
    # shellcheck disable=SC1091
    set -a; source "$(dirname "$0")/../.env"; set +a
  fi
fi

: "${DATABASE_URL:?DATABASE_URL орнотулган эмес}"
BACKUP_DIR="${BACKUP_DIR:-$(dirname "$0")/../backups}"
BACKUP_KEEP="${BACKUP_KEEP:-14}"

# Prisma'га тиешелүү ?schema=... параметрин pg_dump түшүнбөйт — алып салабыз.
PG_URL="${DATABASE_URL%%\?*}"

mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
FILE="$BACKUP_DIR/eiu-portal-$STAMP.sql.gz"

echo "📦 Резервдик көчүрмө: $FILE"
pg_dump --no-owner --no-privileges --format=plain "$PG_URL" | gzip -9 > "$FILE"

SIZE="$(du -h "$FILE" | cut -f1)"
echo "✅ Даяр ($SIZE)"

# Эски көчүрмөлөрдү тазалоо
ls -1t "$BACKUP_DIR"/eiu-portal-*.sql.gz 2>/dev/null | tail -n +"$((BACKUP_KEEP + 1))" | xargs -r rm -f
echo "🧹 Акыркы $BACKUP_KEEP көчүрмө сакталды"
