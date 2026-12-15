# Content schema
foundation.mjs exports the legacy lesson adapter, content type field registry, legacy and question-bank validators and OHLCV validation. Existing lesson IDs, slugs and source files remain canonical. Future content type fields are interface seeds, not fully implemented schemas. Question IDs remain C001–C075.

## Draft 2.3 additions
Legacy arrays remain canonical. `course` (1–6) is independent of `level`. `visual` includes `type`, `normal`, `trap`, `source`, and optional paired numeric `series`. `strategyId` is a stable education identifier for strategy lessons. `d.courses` holds course metadata. `expanded-content.js` appends ID 81–180 and 120 terms without replacing legacy objects. The existing glossary tuple schema remains; richer metadata is outstanding.
