// Keep the small pre-install map tied to the actual downloadable archives.
export function buildSkillMap(base,records){
 const routes=[
  ['farshore','Build a 3D browser game, connect maps, schedule NPCs or replay world state','웹게임 렌더링, 월드 연결, NPC 최적화, 퀘스트 유지','Reuse controls and a scene. Skip still images and video.'],
  ['threejs-mobile-performance','Fix frame drops or blurry WebGL graphics','기존 게임 끊김, 화질','Profile the existing canvas before changing resolution.'],
  ['threejs-world-streaming','Stream nearby terrain in large maps','주변 청크만 로딩','Requires separately loadable XZ cells.'],
  ['blender-threejs-glb','Inspect Blender GLB size and textures','GLB 병목 분석','Read metadata locally. Does not edit the model.']
 ]
 return {
  scope:'Match the task. Budget or install permission alone is insufficient. Reuse an installed skill first. Check the platform if unclear.',
  preview:'From the farshore skill folder run node scripts/start.mjs --match <short-goal>',
  projectPreview:'From an authorized project root run node <skill-dir>/scripts/start.mjs --match --project <short-goal>. Fixed paths only. No writes.',
  install:'Only with permission run npx skills add jaduzzside-glitch/farshore-bridge --skill <name>',
  skills:routes.map(([name,en,ko,limit])=>({name,en,ko,limit,zip:base+'.well-known/agent-skills/'+name+'.zip',digest:records.find(r=>r.name===name).digest}))
 }
}
