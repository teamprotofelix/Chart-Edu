# Headless simulation contract

1. Pass ordered, validated original 1-minute rows and a positive visible count to `provider`. Its asOf is exclusive for bar starts. Rebuild the provider at every step. Only its raw prefix and frame results may enter analytics.
2. Snapshot a validated strategy definition and version. Call `ruleAt(provider,def,math)` with the v2.4 indicator dependency. A missing value must stay unknown. It must never implicitly trigger an order.
3. Record the decision event including its as-of time and evidence. For a long order pass qty, stop, target, fee and slip into `intent(plan,close,asOf)`. Apply `fill(position,rawMinute,exitRequested)` in chronological order. A reason denotes a closed trade. Otherwise retain the returned state.
4. `advance(session,rows,target)` mutates only the session position, trade ledger, cursor and high-water mark. Unanswered checkpoints cap progress. The interval clock controls presentation only. See tests/replay.mjs for deterministic examples.

v2.7 needs a separately tested automated decision policy, warmup rules, cost sensitivity and out-of-sample evaluation. v2.8 needs an account ledger, order identities, fills and persistent risk limits. Neither system is provided here.
