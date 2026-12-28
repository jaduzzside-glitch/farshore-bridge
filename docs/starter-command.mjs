const mode=document.querySelector('#mode')
const out=document.querySelector('#command')
const button=document.querySelector('#copy-command')
const prefix=out.textContent.slice(0,-4)
const label=button.textContent
mode.onchange=()=>{
 out.textContent=prefix+mode.value
 button.textContent=label
}
button.onclick=async()=>{
 try{await navigator.clipboard.writeText(out.textContent);button.textContent='Copied · 복사 완료'}
 catch{const r=document.createRange();r.selectNodeContents(out);getSelection().removeAllRanges();getSelection().addRange(r);button.textContent='Select & copy · 직접 복사'}
}
