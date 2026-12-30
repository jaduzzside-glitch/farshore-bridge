// The imported example is generated from the checked, bundled fixture.
export function mount(run){
 const button=document.getElementById('run')
 const output=document.getElementById('status')
 const ko=document.documentElement.lang==='ko'
 button.hidden=false
 button.onclick=()=>{
  let pass=false
  try{
   pass=JSON.stringify(run())===JSON.stringify(JSON.parse(document.getElementById('expected').textContent))
  }catch{}
  output.dataset.pass=String(pass)
  output.textContent=pass?(ko?'검사 통과 · 예상 결과와 일치합니다.':'Passed · Result matches the example.'):(ko?'검사 실패 · 결과를 확인하세요.':'Check failed. Review the example.')
 }
}
