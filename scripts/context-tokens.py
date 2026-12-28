# /// script
# requires-python = ">=3.10"
# dependencies = ["tiktoken==0.12.0"]
# ///
"""Run from the repository root. Supply a trusted second farshore.mjs to compare."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import tiktoken

goals = ["맵 넘어갈 때만 끊겨", "GLB 최적화", "게임 렉 걸려", "바닥에 자꾸 빠져",
         "맵이 커져서 버벅여", "기존 게임 그래픽 개선해줘"]
enc = tiktoken.get_encoding("o200k_base")
with tempfile.TemporaryDirectory() as folder:
    project = Path(folder)
    (project / "public").mkdir()
    (project / "main.js").write_text("import * as T from 'three';const r=new T.WebGLRenderer();r.setPixelRatio(window.devicePixelRatio)")
    (project / "package.json").write_text('{"dependencies":{"three":"0.180.0"}}')
    shutil.copyfile("docs/city/metro.glb", project / "metro.glb")
    for name, z in [("farshore", 1.1), ("neighbor", -1)]:
        data = {"v": 1, "rows": [[0, 0, -.5, z, 8, 1, 2, 10]]}
        (project / "public" / (name + ".json")).write_text(json.dumps(data))
    for cli in ["farshore.mjs", *sys.argv[1:]]:
        total = 0
        for goal in goals:
            text = subprocess.check_output(["node", str(Path(cli).resolve()), "diagnose", "--goal", goal], cwd=project).decode().strip()
            count = len(enc.encode_ordinary(text))
            total += count
            result = json.loads(text)
            print(goal, result["intent"], [item["kind"] for item in result["candidates"]], count)
        print(cli, "JSON output tokens", total)
