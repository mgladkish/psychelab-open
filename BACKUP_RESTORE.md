# Backup and Restore

Status: guarded local/reference operators. Managed encrypted backups, off-site copies, continuous archiving/PITR, retention, RTO/RPO, and production restore ownership are **OPEN launch requirements**.

## Scope

PostgreSQL database backups and private export-object retention are separate systems. A database backup does not protect external encrypted export objects; object backup must not extend an export beyond its approved lifecycle.

Production backup design records owner, region, encryption/key owner, schedule, retention, immutability, off-site isolation, PITR window, monitoring, access, RTO, RPO, deletion-tombstone source, and exercise cadence.

## Reference backup operator

Set `DATABASE_URL` and `BACKUP_FILE`, then run:

```powershell
npm run db:backup
```

`scripts/backup.ts` creates a PostgreSQL custom-format archive with zstd compression, no owner/ACL, temporary atomic output, restrictive permissions where supported, and `pg_restore --list` structural verification. Existing output is refused unless `BACKUP_OVERWRITE=true`.

The tool suppresses child-process output and passes passwords through `PGPASSWORD`, not command arguments. It does not provide production encryption, off-site storage, retention, or PITR.

Compose example:

```powershell
docker compose --profile operations run --rm backup
```

## Restore prerequisites

Restore only into an isolated destination with web and workers stopped. Confirm the target, backup checksum/source/time, encryption/key access, PostgreSQL compatibility, migration plan, available tombstone source, incident/change ticket, and authorized operators.

Set exact destructive acknowledgements:

- `RESTORE_ACKNOWLEDGEMENT=DESTINATION_DATABASE_WILL_BE_REPLACED`
- `RESTORE_SERVICE_ISOLATION_ACK=WEB_AND_WORKERS_ARE_STOPPED`

Set `RESTORE_FILE`. Production must provide `RESTORE_TOMBSTONE_HOOK`, an executable that replays and verifies all applicable deletion tombstones under the `REPLAY_AND_VERIFY_BEFORE_SERVICE_OPEN` contract. `RESTORE_TOMBSTONE_MODE=verify-empty` is non-production only and fails unless no active/unsafe tombstone remains.

Run:

```powershell
npm run db:restore
```

The operator validates the archive, performs clean/if-exists/single-transaction restore without owner/ACL, and then runs the tombstone gate. A loaded database is explicitly **NOT SAFE TO OPEN** when replay/verification fails.

## Post-restore verification

Before service opens:

1. confirm tombstone replay and value-free coverage manifests;
2. run database preflight and migration-status checks;
3. verify role/RLS and cross-tenant denial using production identities;
4. verify immutable/audit triggers and withdrawal data-use gates;
5. invalidate stale sessions, export grants, caches, and aggregate releases as policy requires;
6. verify current secrets/key versions and provider/AI kill-switch state;
7. compare critical row/count/hash evidence without exporting participant values;
8. test readiness privately and obtain operations, security, privacy, and affected-study approval.

Record actual duration, recovered point, data loss, failures, operator actions, hashes, and follow-up work. Do not assert RTO/RPO until repeated managed exercises support them.

## Failure handling

Keep services closed. Preserve the isolated database and operator logs, activate `INCIDENT_RUNBOOK.md`, and retry only after root cause and authorization. Never bypass tombstone replay, RLS, or integrity checks to meet availability targets.
