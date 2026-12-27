# Run with Blender --background --factory-startup --python-exit-code 1
import bpy, sys, os
sys.path.insert(0,os.getcwd())
sys.dont_write_bytecode=True
import blender
blender.register()
start = set(bpy.data.objects)
for style in ['COAST','NIGHT','METRO']:
    assert bpy.ops.farshore.district(style=style,seed=7)=={'FINISHED'}
    group = list(g for g in bpy.data.collections if g.get('farshore_layout'))[-1]
    assert len(group.objects)==37 and not start.intersection(group.objects)
assert start.issubset(set(bpy.data.objects))
bpy.context.view_layer.objects.active=group.objects[0]
assert bpy.ops.farshore.save(filepath=os.path.abspath('docs/city/metro.glb'))=={'FINISHED'}
blender.unregister()
print('PASS three district styles, existing objects preserved, GLB exported')
