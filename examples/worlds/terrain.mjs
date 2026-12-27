// A single source for each world's geometry and its exported boundary.
export function terrain(side) {
  const pine=side===1
  const rows=[[0,-24,-.6,side*36,40,1,72,pine?0x528972:0xb96c51],
    [0,24,-.6,side*36,40,1,72,pine?0x528972:0xb96c51],
    [0,0,-.5,side*36,8,1,72,0xdac295]]
  for(let i=0;i<16;i++) {
    const z=side*(2+i*4)
    for(const sign of [-1,1]) {
      const x=sign*(6+(i*7+sign+1)%6), h=5+(i*3+sign)%5
      rows.push([0,sign*3.9,.04,z,.17,.08,3.9,0xffe3ad])
      if(pine) {
        rows.push([2,x,1,z,.6,2,.6,0x603b2e],[1,x,h*.54,z,4,h*.78,4,0x135655],
          [1,x,h*.83,z,3,h*.63,3,0x268675])
      } else {
        rows.push([2,x,h/2,z,3,h,3,0xb84e32],[2,x,h,z,3.4,.55,3.4,0xffae68])
        if(i%3===1 && sign===1) rows.push([0,0,5,z,2*x,1,2,0xce6840])
      }
      rows.push([1,sign*(17+i%5),4,z,14,12+i%7,13,pine?0x386168:0x963d46])
    }
  }
  return rows
}
