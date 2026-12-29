# Build a world together

[Community · Suggest a problem, verify a fix or pick a starter task](https://jaduzzside-glitch.github.io/farshore-bridge/community.html)

## No code required
[Open the island editor](https://jaduzzside-glitch.github.io/farshore-bridge/library/). Change the seed or height to create a new landscape. Select the GitHub proposal button. Replace YOUR-GITHUB-ID with your handle, give the preset a unique lowercase id and submit the issue if you agree to share those numbers under MIT. Do not include private data. A public GitHub account is required only to submit.

The [community checks](https://github.com/jaduzzside-glitch/farshore-bridge/actions/workflows/community.yml) run on issues titled [Preset] and validate a single JSON line. A failed check does not publish anything. Edit the issue to retry. Only numeric settings and simple identifiers are accepted. No uploaded programs run through this workflow.

## Submit a pull request
Append one object to docs/library/presets.json. Use id, author, seed (0–2147483647), amplitude (5–65), pitch (12–75). All numbers are integers. For a new module include original source URL and immutable revision, license and credits, modifications, host dependencies, a disposal path, a reproducible offline test and a minimal example. Do not submit third-party assets you cannot redistribute.

Run npm ci --ignore-scripts and npm test. For browser changes run npx playwright install chromium then npm run test:worlds. For a library runtime change run npm run build:demo and include the updated browser modules.

## Review
A maintainer verifies authorship, license, visible usefulness, duplicate entries and tests. Merge reviewed settings into docs/library/presets.json with a link to the issue and preserve the contributor handle. Pages reads that file after deployment. The CLI reads the catalog from its installed checkout. Existing installations need an update. New code always requires separate review. No automatic merging.

## Contribute a reusable solution

Start with a reproducible [problem report](https://github.com/jaduzzside-glitch/farshore-bridge/issues/new?template=solution.yml) or a pull request. Search the catalog for overlap. For a plain JavaScript module:

1. Add library/ID.mjs exporting the function named ID, library/ID.LICENSE and a Node test in library/tests/ID.test.mjs. Use a short lowercase ID. Include real success and failure cases.
2. Add one entry to library/catalog.json with en, ko, tags, usage and limit. The current catalog accepts MIT modules only. For original Farshore code retain LICENSE.txt. For reused code preserve upstream notices and supply origin in the form owner/repo/full-commit-hash/path. No proprietary content, private data or external runtime downloads.
3. Run npm run catalog and npm test. Commit generated files in docs/solve. Browser examples require a reviewed local example in docs/solve/app.mjs. Test with npm run test:worlds.
4. A maintainer reviews the source, rights, edge cases and tests before merging. Code in pull requests runs in isolated GitHub-hosted jobs with read-only content permissions and no deployment credentials. Publishing a registry bundle is a separate manually triggered job.

### Start from a failing contract

Choose one unclaimed idea from [the task list](https://jaduzzside-glitch.github.io/farshore-bridge/solve/tasks.json). Check open issues and PRs for work already in progress. Read its test first. In a scratch directory save the test and add an ES module with the same basename without .test. Run node --test NAME.test.mjs. The contract describes minimum behavior only. Add edge cases and follow the contribution checks above. Do not publish code, issue text or project data without permission. A maintainer should remove completed tasks from the queue when accepting a contribution.

### Verify a candidate against the published task

Review the implementation and the test first. For example, from a trusted checkout run:

```sh
node scripts/verify-contribution.mjs batch /path/to/batch.mjs
```

This runs the public test with just the candidate module and test copied to a temporary directory. It executes code on your computer. The directory checks portability and provides no security isolation. Use an isolated runner for untrusted submissions. Keep the published contract in docs/solve/tasks/ after removing an accepted task from tasks.json. The project test suite automatically runs matching contracts on implementations in library/ and verifies the published source matches. Passing a contract does not replace review of licensing, attribution, safety or additional edge cases.

## Keeping standalone skills reproducible

Run `npm run catalog` after changing a starter or skill. Commit the refreshed snapshots in skills/farshore/scripts and the ZIP files and index in docs/.well-known/agent-skills. The allowlist in scripts/skills.py controls the files. Edit the source files, not their generated copies. npm test verifies content and SHA-256, then extracts only the starter ZIP and tests all six modes from temporary directories.

## Replay

For a crossing report, describe the original and destination gate, the repeated route and the one change tested. Include the prior case ID if you reused a case. Keep synthetic runs separate from independent project checks. The numeric record omits project paths. Review it before posting. A successful replay reproduces the classification only.

Use the installed CLI or replace `farshore` with `node farshore.mjs` in this checkout. All operations below are local and read-only. No project scan or GitHub login is needed.

```sh
farshore feedback learn stream
echo '{"topic":"stream","stops":20,"radius":1,"tileMiB":8,"budgetMiB":100}' | farshore feedback suggest
echo '{"topic":"gap","gapMm":125}' | farshore feedback compare
farshore feedback draft < saved-benchmark.json
farshore feedback validate < record.json
```

Save a benchmark response from apply or verify, including an inconclusive comparison. Keep the original JSON private. Draft accepts the complete response locally and selects numeric metrics only. Do not pipe a failing apply into another operation that hides its exit code. For a missing measurement use the ordinary solution form.

In full or compact MCP call `farshore_library` with `{"goal":"feedback","inputs":{"op":"suggest","data":{"topic":"stream","stops":20,"radius":1,"tileMiB":8,"budgetMiB":100}}}`. Use learn with query or id, compare for arithmetic, suggest for a next experiment, draft for a local record or validate with id and data. Learn returns up to three entries at offset 0. No new tools to install.

- Stream uses a straight path with one tile of movement per stop. The comparison holds radius constant. Suggested radii change visibility. This estimates loads, not FPS.
- Gap uses two flat synthetic floors separated by 0–1000 mm. Check actual collision in both directions.
- Frames uses route idle or walk, method cap-dpr, smooth, batch, lod, preload or custom. Supply before and after as three arrays of draw intervals in ms, each covering about 1200 ms. The compact record stores four rows per side (total then three windows), each containing draw rate, p95 ms, count above 50 ms, interval count and elapsed ms. The checker replays the decision on reported numbers. It cannot authenticate those numbers or rerun a private scene.

### From idea to reuse

1. Check the local case ID and search existing issues. An ID identifies normalized input, not the originator. Related ideas can share the same case. Prefer linking an existing discussion.
2. Inspect draft.record and decide whether the figures are safe to publish. With explicit authorization only, open the [evidence form](https://github.com/jaduzzside-glitch/farshore-bridge/issues/new?template=evidence.yml), use draft.title and paste the single record line. Explain a new approach, failure or independent run, credit sources and include the smallest public reproduction. Use the [general form](https://github.com/jaduzzside-glitch/farshore-bridge/issues/new?template=solution.yml) for other topics.
3. Issue checks only recompute the case. They never evaluate submitted code, post replies or merge. Maintainers must check licenses, attribution, safety, duplicate IDs and reproduction. For independent confirmation, record who reran what on which version in the review. Never count issue validation as independent replication or adoption.
4. For an accepted case add a row to docs/solve/solutions.json in a reviewed pull request. Use source reviewed, author (public GitHub handle), issue (number), idea (reviewed plain text, 12–240 characters), data and expected (the result object from validate). Keep seed entries separate. For an existing input improve its discussion instead of duplicating it. Submit code separately under the module rules above. Run npm test. After publication update the client to load the new local catalog. Matching diagnoses surface a reference, never execute a proposed solution.
