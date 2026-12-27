import {GLTFLoader} from './GLTFLoader.js'
// Only the self-contained, untextured Farshore grid format is accepted.
export async function district(bytes){
 if(bytes.byteLength>16000000)throw Error('16 MB limit')
 const view=new DataView(bytes)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error('Expected GLB 2')
 const data=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,view.getUint32(12,true))))
 if(data.buffers?.length!==1||data.buffers[0].uri||data.images||data.extensionsUsed||data.nodes?.length!==37||
    data.nodes.some(n=>n.extras?.farshore!=='grid-24-v1'))throw Error('Expected Farshore grid')
 const loader=new GLTFLoader()
 const {scene}=await loader.parseAsync(bytes,'')
 return scene
}
