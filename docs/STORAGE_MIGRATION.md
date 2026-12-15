# Storage
Legacy completed.v1 and dojo.v2 keys stay authoritative, so no destructive migration is needed. Backup v1 validates known lesson/question IDs and theme, then replaces only four owned keys after confirmation. Rollback is best-effort if browser storage is unavailable. Recent lesson is recorded only on new visits. No data is transmitted.

## Expanded Academy draft
`chart-atlas.expanded.v1` adds favorites, recent searches and at most 100 assessment results. Schema-1 backup supports an optional expanded field. Old backup files without the field leave the new record intact. Explicit reset clears it. Invalid existing extended storage is not silently replaced; backup/restore validation remains strict.
