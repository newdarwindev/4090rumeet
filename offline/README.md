# Offline release-check evidence slice
From a fresh checkout with Node.js 20+ (no packages, network services or accounts):

```sh
node --test test/desk.test.mjs offline/contract.test.mjs
node offline/demo.mjs fresh > /tmp/rumeet-fresh.json
node offline/demo.mjs stale > /tmp/rumeet-stale.json
node offline/demo.mjs replay /tmp/rumeet-fresh.json
```

Use `missing` or `wrong` for additional negative scenarios. The demo makes two kinds of fixture reads: one executor attempt per approved revision and a separate observer read. The observer does not receive the executor's result. Replay accepts only a saved receipt bundle and does not access a destination. The demo removes its scratch directory after emitting cleanup evidence; a caller that needs to preserve a journal between process attempts can use the execution contract directly.

Contracts: `rehearsal.mjs` enforces separate A/B fixture-room grants; `execution.mjs` binds an owner approval to a closed procedure schema and keeps an exclusive claim before the read; `observer.mjs` reads and scores the replica and projects the receipt chain. Written receipts are simulation evidence, not cryptographically authenticated logs. An interrupted claim with no readable receipt fails closed as unknown and is not retried.

**Evidence level:** this is a single-process offline composition of separately testable local modules with synthetic inputs. Grants enforce fixture scopes, not OS sandboxing; there are no upstream runtime adapters or production security claims. The visible Pages simulator is unchanged. The public donor revisions in `donors.json` are references, not imported dependencies or validated implementation pins for the 25 mockups. Private source locations are intentionally not linked. A later integration must pin and independently verify the actual presentation and runtime adapters before promoting the evidence tier.
