// MIT · Farshore contributors. Four-way BFS on rows of '.' and '#'.
export function path(grid,start,goal) {
  const w=grid?.[0]?.length,h=grid?.length
  if(!Array.isArray(grid)||!w||w*h>4000000||
    !grid.every(row=>typeof row==='string'&&row.length===w&&/^[.#]+$/.test(row)))
    throw new RangeError('Expected rectangular .# grid up to 4M cells')
  const cell=([x,y])=>Number.isInteger(x)&&Number.isInteger(y)&&grid[y]?.[x]==='.'?y*w+x:-1
  const s=cell(start),g=cell(goal)
  if(s<0||g<0)return []
  const prev=new Int32Array(w*h).fill(-1),queue=new Int32Array(w*h)
  let tail=1
  queue[0]=s
  prev[s]=s
  for(let head=0;head<tail;head++){
    const i=queue[head]
    if(i===g){
      const route=[]
      for(let j=g;;j=prev[j]){
        route.push([j%w,Math.floor(j/w)])
        if(j===s)return route.reverse()
      }
    }
    const x=i%w
    for(const j of [x<w-1?i+1:-1,i+w,x>0?i-1:-1,i-w]){
      if(prev[j]!==-1||grid[Math.floor(j/w)][j%w]==='#')continue
      prev[j]=i
      queue[tail++]=j
    }
  }
  return []
}
