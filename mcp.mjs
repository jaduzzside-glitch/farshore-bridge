#!/usr/bin/env node
import {serve} from './library/stdio.mjs'
import {usage} from './library/usage.mjs'
import {selectTools} from './library/toolset.mjs'
import {readFileSync} from 'node:fs'
import {realpath} from 'node:fs/promises'
const project=process.argv[2]||process.env.FARSHORE_PROJECT
const root=project?await realpath(project):null
const {version}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url)))
await serve({name:'farshore',version},selectTools(root,process.env.FARSHORE_TOOLS),usage)
