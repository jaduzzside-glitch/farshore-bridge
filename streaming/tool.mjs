import {invalid} from '../library/stdio.mjs'
import {plan} from './plan.mjs'
const tool={name:'plan_world_streaming',description:'Estimate open-world chunk loads, teleport bursts and resident tile memory for a Three.js XZ route. Compare a smaller radius under a tile budget. Local math only.',
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
 inputSchema:{type:'object',additionalProperties:false,required:['route','size','radius','tileMiB','budgetMiB'],properties:{
 route:{type:'array',minItems:1,maxItems:4096,description:'Successive player [x,z] positions in world units',items:{type:'array',minItems:2,maxItems:2,items:{type:'number'}}},
 size:{type:'number',exclusiveMinimum:0,description:'Square tile side in world units'},
 radius:{type:'integer',minimum:0,maximum:64,description:'Number of neighbor rings'},
 tileMiB:{type:'number',minimum:0.000001,maximum:1e9,description:'Estimated memory per loaded tile, not download size'},
 budgetMiB:{type:'number',minimum:0.000001,maximum:1e9,description:'Memory allocated for resident tiles only'}
 }}}
export const streaming={tool,run(args){
 try{return plan(args)}catch(e){throw invalid(e.message)}
}}
