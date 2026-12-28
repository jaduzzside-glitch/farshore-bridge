#!/usr/bin/env node
import {serve} from '../library/stdio.mjs'
import {streaming} from './tool.mjs'
await serve({name:'farshore-threejs-open-world-streaming',version:'1.0.0'},[streaming])
