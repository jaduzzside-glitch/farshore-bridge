import {parentPort,workerData} from 'node:worker_threads'
import {proposeMove} from '../world-runtime.mjs'
parentPort.postMessage(proposeMove(workerData,[1,0,0]))
