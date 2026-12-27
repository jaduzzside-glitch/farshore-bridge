# SPDX-License-Identifier: GPL-3.0-or-later
"""Headless generation. Use Blender with --background --factory-startup."""
import argparse, pathlib, sys, bpy, importlib.util
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Run in a fresh background Blender session")
args = argparse.ArgumentParser()
args.add_argument('style',choices=['COAST','METRO','NIGHT'])
args.add_argument('seed',type=int)
args.add_argument('output',type=pathlib.Path)
options = args.parse_args(sys.argv[sys.argv.index('--')+1:])
target = options.output.resolve()
if target.suffix.lower()!='.glb' or target.exists():
    raise ValueError("Expected a new .glb path")
spec = importlib.util.spec_from_file_location('farshore_district',pathlib.Path(__file__).with_name('__init__.py'))
module = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode=True
spec.loader.exec_module(module)
group = module.district(bpy.context.scene,options.style,options.seed)
if module.export_glb(group,str(target))!={'FINISHED'}:
    raise RuntimeError("Export failed")
