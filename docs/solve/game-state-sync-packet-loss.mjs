import {mount} from '../problem-run.mjs'
import {deliveries,subscriptions,worldGrid} from '../library/world-runtime.mjs'
const demo=({deliveries,subscriptions,worldGrid})=>{
  const grid=worldGrid('demo',{history:1}),cell=grid.cell(0,0)
  const client=subscriptions(),view=client.reader(cell.cursor.scope)
  const send=()=>deliveries(grid.nearby(0,0),client.cursors()).packets[0]
  cell.object('gate',{open:false})
  client.receive(send())
  cell.object('gate',{open:true})
  cell.object('gate',{locked:false})
  const recovery=send()
  client.receive(recovery)
  return [recovery.base===null,view.read('object','gate').open]
 }
mount(()=>demo({deliveries,subscriptions,worldGrid}))
