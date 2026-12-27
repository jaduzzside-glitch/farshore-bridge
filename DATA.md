# Farshore Bridge data handling and support

## Local tools

farshore_start_3d interprets a short goal locally. It returns a preview by default. With create=true and a configured project directory it writes a new farshore-world subdirectory with bundled assets. Goals are not saved to disk. The browser copies a public preset link only when asked. Local GLBs and gameplay state are not included. No service is started automatically.

Generated city projects store only rendering and movement settings with revision numbers in farshore-settings.jsonl. The tune tool reads this history and appends requested changes. AI remix copies the public preset URL and a numeric frame report to your clipboard. No files or metrics are submitted.

The bundled MCP server uses standard input and output. It makes no network requests. A dry run returns an integration example. With an explicitly configured project directory, farshore_check_3d reads public/farshore.json and returns a summary or a diagnostic. With install set to true, farshore_connect_3d creates a new farshore directory and writes an adapter, bridge and license. Remove that directory and its imports to uninstall. The library installer reads its local catalog and checks existing module files and the Three.js version when required. It writes selected modules and notices only on install. Undo archives matching folders under the project. Your agent application may handle inputs and results under its own settings.

## Browser integration

When the player approaches a configured seam, the browser requests a small public geometry file from the neighboring host. The preview request omits credentials and referrer. A separate user action loads the destination. The entry fragment contains lateral position and heading, visible to the destination page and in browser history. Ordinary hosting infrastructure can receive request metadata such as IP addresses. The SDK does not report player movement to a central analytics service.

Only export geometry that is safe to publish. The publisher controls hosting, public URLs, CORS settings and deletion of those files.

## Optional reporting and support

The GitHub issue form for world links is public. Report only URLs you intend to share. Open reports may be aggregated into a directed graph. Close a report to exclude it from future active counts. Public history and prior aggregate counts may remain. Repository traffic and file downloads may also be analyzed in aggregate.

[Ask for support](https://github.com/jaduzzside-glitch/farshore-bridge/issues/new). Include the client name, version and error code. Do not post access tokens, private project paths, player data or confidential source code.
