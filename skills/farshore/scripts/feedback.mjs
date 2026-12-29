import {cli} from './library/feedback.mjs'
try{console.log(JSON.stringify(await cli(process.argv.slice(2))))}
catch(e){console.error(e.message);process.exitCode=1}
