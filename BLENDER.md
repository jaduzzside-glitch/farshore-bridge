# Blender to Three.js · Walkable open world starter

[Blender extension ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/farshore-blender.zip) · [Walk the demo](https://jaduzzside-glitch.github.io/farshore-bridge/city/) · [Offline web starter](https://jaduzzside-glitch.github.io/farshore-bridge/solve/city.zip)

Generate 36 editable buildings and streets in an isolated collection. Seeded COAST, METRO and NIGHT palettes share a grid, so the web player reuses movement and building collisions. NIGHT changes the palette only. Tested with Blender 5.3.0 and Three.js 0.180.0.

## Artist

1. In Blender preferences use Install from Disk with the Blender ZIP. Enable Farshore District. In the 3D viewport press N and open Farshore. Generate a district, choose style and seed.
2. Edit heights, facades and materials. Keep footprints, object metadata and grid positions fixed. Each generation adds a collection at the origin. Hide previous collections if they overlap.
3. Select a generated block. Export Farshore GLB exports its whole collection. Review its contents first.
4. Choose Open GLB in the demo. Walk with WASD, arrows or touch controls. Local files stay in the browser.

Blender에서 확장 ZIP을 설치하고 3D 뷰포트에서 N → Farshore → Generate를 누르세요. 건물 하나를 선택해 Export로 구역을 저장한 뒤 웹 데모에서 GLB 열기를 누르세요. 생성할 때마다 같은 위치에 별도 컬렉션이 생깁니다.

## Coding agents

From the repo root, or inside the extracted extension without the blender/ prefix, generate a new file. No account or plugin installation required for this command.

```sh
blender -b --factory-startup --python-exit-code 1 --python blender/generate.py -- METRO 42 district.glb
```

Inside the extracted farshore-city folder run `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Choose your generated file. To automate this step in your own copy, use district(arrayBuffer) in view.mjs, then add the returned group to your scene. Keep the original street group hidden. Reuse city(THREE).walkable(x,z) for movement.

The viewer is specific to this 144 m grid with 37 tagged nodes and untextured GLB files up to 16 MB. Only use trusted files. No interiors, actors, historically accurate maps or automatic collision updates for moved buildings. The generated grid is a starting scene. The bridge needs separate exit geometry and a public neighbor before crossing between worlds.

The Blender extension in blender/ is GPL-3.0-or-later. The web starter uses MIT code including Three.js and the two loader utilities adapted to use local imports. License files ship in their respective archives.
