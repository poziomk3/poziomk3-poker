# Open Questions

1. ~~Build order~~ Decided: tables -> review -> trainer.
2. Trainer must-have tools: benchmark is GTO Wizard (Study, Practice, Range Builder, Analyzer / hand import). Open: which come first after the maths tools, and which can wait.
3. ~~Solver data source~~ Decided: ship a licence-clean "math check" review first (equity vs pot odds), then generate our own preflop strategies with a self-written CFR solver (6-max, 100bb); postflop later from offline-solved spots. Open: stack depths and formats beyond that, and a licence for any third-party data if we ever want it. (postflop-solver / WASM Postflop and TexasSolver are AGPL-3.0: running them offline and shipping only the output is the safe way to use them; embedding them would force publishing the app's source.)
4. Hand-history import: confirm GGPoker export format and its terms of service; any other sites?
5. Post-hand review: postflop scope and how to estimate opponent ranges; should "hide reviews" also be a table-level host option?
6. Guests: any persistence at all (progress, nickname)?
7. Tournament specifics: blind structure, payouts, rebuys, multi-table or single-table only?
8. Table limits: max seats, number of concurrent tables expected.
9. Language(s) of the UI and theory content; mobile priority.
10. Monetization model (subscription for trainer? ads? none?) - affects hosting tier and licenses.
11. Deeper-stack preflop charts (range study): how to value a call that is not all-in. Options: solve postflop too (heavy, and needs real compute), a calibrated equity-realisation model (needs data to calibrate against), or use data from a solver the owner is licensed to redistribute. The tree solver in `packages/solver` is ready; the charts wait on this.
