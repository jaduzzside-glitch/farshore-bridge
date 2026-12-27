# SPDX-License-Identifier: GPL-3.0-or-later
"""Farshore contributors. No network, no scene reset, no external assets."""
import bpy
import random
from bpy_extras.io_utils import ExportHelper

def district(scene, style="COAST", seed=42):
    collection = bpy.data.collections.new("Farshore District")
    scene.collection.children.link(collection)
    collection["farshore_layout"] = "grid-24-v1"
    rng = random.Random(seed)
    palette = {
        "COAST": (0xf7e3c2,0xd78454,0x267d80,0xffbe52),
        "METRO": (0x52677e,0xc1bfb3,0x163856,0xc3eaff),
        "NIGHT": (0x403658,0x242645,0x181b37,0xff669e),
    }[style]
    mats = []
    for color in (*palette,0x494551,0xa5a09a):
        mat = bpy.data.materials.new("District %06x" % color)
        rgb = tuple(((color >> n & 255)/255)**2.2 for n in (16,8,0))
        mat.diffuse_color = (*rgb,1)
        mats.append(mat)
    def part(name, location, boxes):
        verts, faces, colors = [], [], []
        for x,y,z,w,d,h,material in boxes:
            start = len(verts)
            verts.extend((x+i*w/2,y+j*d/2,z+k*h/2)
                         for k in (-1,1) for j in (-1,1) for i in (-1,1))
            for face in ((0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)):
                faces.append(tuple(start+i for i in face))
                colors.append(material)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        for mat in mats:
            mesh.materials.append(mat)
        for poly, color in zip(mesh.polygons,colors):
            poly.material_index = color
        mesh.update()
        obj = bpy.data.objects.new(name,mesh)
        collection.objects.link(obj)
        obj.location = location
        obj["farshore"] = "grid-24-v1"
    roads = [(0,0,-.1,144,144,.2,4)]
    for i in range(-3,3):
        for j in range(-3,3):
            x,y = i*24+12,j*24+12
            roads.append((x,y,.06,18,18,.12,5))
            floors = rng.randint(1,3 if style=="COAST" else 9)
            h = 3*floors+.4
            boxes = [(0,0,h/2,16,16,h,rng.randrange(2)),(0,0,h,16.5,16.5,.38,2),
                     (2,1,h+.8,6,4,1.6,1)]
            for side in [-1,1]:
                for level in range(floors):
                    z = 1.65+3*level
                    for k in [-6,-3,0,3,6]:
                        m = 3 if rng.random()<.35 else 2
                        boxes.extend([(k,side*8,z,1.9,.16,1.8,m),(side*8,k,z,.16,1.9,1.8,m)])
                boxes.append((0,side*8.4,2.85,6,1.5,.18,3))
            part("Block %d %d"%(i,j),(x,y,0),boxes)
    part("Streets",(0,0,0),roads)
    return collection

def export_glb(collection,filepath):
    if collection.get("farshore_layout")!="grid-24-v1":
        raise ValueError("Choose a Farshore collection")
    return bpy.ops.export_scene.gltf(filepath=filepath,export_format='GLB',
        collection=collection.name,export_yup=True,export_extras=True,
        export_cameras=False,export_lights=False,export_animations=False)

class FARSHORE_OT_build(bpy.types.Operator):
    bl_idname = "farshore.district"
    bl_label = "Generate Farshore District"
    bl_options = {'REGISTER','UNDO'}
    style: bpy.props.EnumProperty(name="Style",items=[(s,s.title(),"") for s in ("COAST","METRO","NIGHT")])
    seed: bpy.props.IntProperty(name="Seed",default=42)
    def invoke(self,context,event):
        return context.window_manager.invoke_props_dialog(self)
    def execute(self,context):
        group = district(context.scene,self.style,self.seed)
        self.report({'INFO'},group.name)
        return {'FINISHED'}

class FARSHORE_OT_save(bpy.types.Operator,ExportHelper):
    bl_idname = "farshore.save"
    bl_label = "Export Farshore GLB"
    filename_ext = ".glb"
    def execute(self,context):
        obj = context.active_object
        groups = [g for g in obj.users_collection if g.get("farshore_layout")=="grid-24-v1"] if obj else []
        if len(groups)!=1:
            self.report({'ERROR'},"Select a generated block first")
            return {'CANCELLED'}
        return export_glb(groups[0],self.filepath)

class FARSHORE_PT_panel(bpy.types.Panel):
    bl_label = "Farshore District"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = "Farshore"
    def draw(self,context):
        self.layout.operator("farshore.district")
        self.layout.label(text="Select a block before export")
        self.layout.operator("farshore.save")

classes=(FARSHORE_OT_build,FARSHORE_OT_save,FARSHORE_PT_panel)
def register():
    for cls in classes:
        bpy.utils.register_class(cls)
def unregister():
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)
