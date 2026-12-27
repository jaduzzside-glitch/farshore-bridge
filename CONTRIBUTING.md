# Build a world together

## No code required
[Open the island editor](https://jaduzzside-glitch.github.io/farshore-bridge/library/). Change the seed or height to create a new landscape. Select the GitHub proposal button. Replace YOUR-GITHUB-ID with your handle, give the preset a unique lowercase id and submit the issue if you agree to share those numbers under MIT. Do not include private data. A public GitHub account is required only to submit.

The [community checks](https://github.com/jaduzzside-glitch/farshore-bridge/actions/workflows/community.yml) run on issues titled [Preset] and validate a single JSON line. A failed check does not publish anything. Edit the issue to retry. Only numeric settings and simple identifiers are accepted. No uploaded programs run through this workflow.

## Submit a pull request
Append one object to docs/library/presets.json. Use id, author, seed (0–2147483647), amplitude (5–65), pitch (12–75). All numbers are integers. For a new module include original source URL and immutable revision, license and credits, modifications, host dependencies, a disposal path, a reproducible offline test and a minimal example. Do not submit third-party assets you cannot redistribute.

Run npm ci --ignore-scripts and npm test. For browser changes run npx playwright install chromium then npm run test:worlds. For a library runtime change run npm run build:demo and include the updated browser modules.

## Review
A maintainer verifies authorship, license, visible usefulness, duplicate entries and tests. Merge reviewed settings into docs/library/presets.json with a link to the issue and preserve the contributor handle. Pages reads that file after deployment. The CLI reads the catalog from its installed checkout. Existing installations need an update. New code always requires separate review. No automatic merging.
