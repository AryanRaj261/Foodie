#!/usr/bin/env bash
set -euo pipefail

# Automated MongoDB Backup & Restore Verification Script
# Usage:
#   MONGODB_URI="mongodb+srv://..." RESTORE_VERIFY_URI="mongodb://127.0.0.1:27017/foodiehub_restore_verify" \
#   bash scripts/backup-and-restore-test.sh

if [ -z "${MONGODB_URI:-}" ]; then
  echo "ERROR: MONGODB_URI must be set." >&2
  exit 1
fi

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
ARCHIVE_PATH="${BACKUP_DIR}/foodiehub-${TIMESTAMP}.archive.gz"
mkdir -p "${BACKUP_DIR}"

echo "[1/4] Creating compressed logical backup: ${ARCHIVE_PATH}"
mongodump --uri="${MONGODB_URI}" --gzip --archive="${ARCHIVE_PATH}"

if [ ! -s "${ARCHIVE_PATH}" ]; then
  echo "ERROR: Backup archive is empty or missing!" >&2
  exit 1
fi
ARCHIVE_SIZE="$(du -h "${ARCHIVE_PATH}" | cut -f1)"
echo "[2/4] Backup archive created successfully (${ARCHIVE_SIZE})"

if [ -n "${RESTORE_VERIFY_URI:-}" ]; then
  echo "[3/4] Running isolated restore verification into RESTORE_VERIFY_URI..."
  mongorestore --uri="${RESTORE_VERIFY_URI}" --gzip --archive="${ARCHIVE_PATH}" --drop --quiet
  echo "[4/4] Restore verification succeeded! Cleaning up temporary verification collections..."
  if command -v mongosh >/dev/null 2>&1; then
    mongosh "${RESTORE_VERIFY_URI}" --quiet --eval "printjson(db.getCollectionNames().map(c => ({ collection: c, docs: db.getCollection(c).countDocuments() }))); db.dropDatabase();"
  fi
else
  echo "[3/4] RESTORE_VERIFY_URI not provided — skipping isolated restore test (set RESTORE_VERIFY_URI to enable full restore drill)."
fi

echo "Backup & restore verification complete."
