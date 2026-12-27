# Blender to Three.js GLB Inspector

[Try in a browser](https://jaduzzside-glitch.github.io/farshore-bridge/glb/) · [Download MCPB](https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/glb-v1.0.0/farshore-blender-threejs-glb.mcpb) · [Source for the inspector and agent skill](../skills/blender-threejs-glb/)

Use this standalone tool when a Blender model is heavy, fails to load, or needs a decoder. It reads the GLB 2.0 header and the first JSON chunk (8 MiB maximum). It never loads textures, resolves URIs, edits the scene or sends metadata over the network. Clients receive numeric aggregates and recognized decoder names. Model names, original JSON and resource URLs stay out of the report.

## From a checkout with Node 22+

```sh
node skills/blender-threejs-glb/scripts/check.mjs docs/city/metro.glb
node examples/glb-test.mjs
```

The sample has 37 meshes, 45,324 estimated triangles and 132 primitive instances. Check actual draw calls before changing the model. The report counts all mesh nodes, including instances, across scenes. It ignores visibility and culling. The image byte metric sums unique embedded buffer views. It excludes linked files and data URIs. The grid metadata flag only compares header markers with the city viewer's expectations. The tool is not a full glTF validator.

## MCP client setup

Install the release MCPB in a compatible client and select a directory containing your models. For manual stdio setup use a reviewed checkout and change both absolute paths.

```json
{"mcpServers":{"blender-threejs-glb":{"command":"node","args":["/absolute/path/farshore-bridge/glb/mcp.mjs","/absolute/path/models"]}}}
```

Call `inspect_blender_glb` with `{"path":"city.glb"}`. Use forward slashes for subdirectories. Symlinks, hard links and parent traversal are refused. Use a trusted folder that is not being modified concurrently. For the sample, select docs/city and use metro.glb. No Blender installation is required.

## Agent skill without MCP

```sh
npx skills add jaduzzside-glitch/farshore-bridge --skill blender-threejs-glb
```

The skill includes both Node scripts. It runs without the game starter or an external model service.
