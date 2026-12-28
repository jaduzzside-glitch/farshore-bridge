#!/usr/bin/env node
import {serve} from '../library/stdio.mjs'
import {inspector} from './tool.mjs'
await serve({name:'farshore-blender-threejs-glb',version:'1.0.0'},[inspector(process.argv[2]||process.env.FARSHORE_GLB_ROOT)])
