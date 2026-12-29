import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export function board({base,repo,escape,page,emit}){
 const tasks=JSON.parse(readFileSync('docs/solve/tasks.json'))
 const guide=repo+'/blob/main/CONTRIBUTING.md'
 const cards=tasks.map(({id,title,ko,accept,test})=>{
  assert.match(id,/^[a-z][a-z0-9]*$/)
  assert.equal(test,base+'solve/tasks/'+id+'.test.mjs')
  const check=repo+'/issues?q='+encodeURIComponent('is:open '+id+' in:title,body')
  const brief=`Farshore · ${title} (${ko}). Check existing work at ${check} and review ${guide}. If already underway, offer to verify it instead of duplicating it. Otherwise review the public test at ${test} before running it. In a fresh scratch folder with permission implement ${id}.mjs next to ${id}.test.mjs. Run node --test ${id}.test.mjs and add edge cases. Requirements: ${accept.join('. ')}. Report failures, limits, source and license. Do not send private information or post anything without explicit permission.`
  return `<article class="card" id="${id}"><small>${id}.mjs</small><strong>${escape(ko)}</strong><span>${escape(title)}</span>
<ul>${accept.map(a=>'<li>'+escape(a)+'</li>').join('')}</ul>
<nav><a href="${check}">진행 중인 작업 확인</a><a href="${test}" download>Test ↓</a></nav>
<button class="brief">AI 작업 설명 복사 · Copy</button><details><summary>작업 설명 보기</summary><p style="overflow-wrap:anywhere">${escape(brief)}</p></details></article>`
 }).join('')
 emit('community.html',page('community.html','Farshore community · Contribute a test or a reusable module','Find open source tasks, test another implementation or propose a repeatable problem.',
 `<p class="label">FARSHORE / COMMUNITY</p><h1>한 번 푼 문제를 <em>함께 쓰기</em></h1>
<p>반복해서 만드는 기능을 알려 주세요. 작은 공개 예시와 기대한 결과만 있어도 시작할 수 있습니다. 비공개 코드나 개인정보는 빼 주세요.</p>
<nav><a class="primary" href="${repo}/issues/new?template=solution.yml">문제 제안 · Suggest</a><a href="${repo}/pulls">변경 검증 · Review</a><a href="${repo}/issues/new?template=world.yml">월드 연결 공유</a></nav>
<h2>해결책 재현 · Replay a fix</h2>
<p><code>farshore feedback learn</code>으로 검토한 사례를 찾으세요. 운영자 예시는 seed로 표시됩니다. 공유는 선택 사항입니다. 제출 전 공개할 숫자와 설명을 확인하세요.</p>
<nav><a href="${base}solve/solutions.json">사례 JSON</a><a href="${guide}#replay">검증 방법</a><a href="${repo}/issues/new?template=evidence.yml">개선안 제안</a></nav>
<h2>초기 과제 · Starter tasks</h2>
<p>운영자가 준비한 과제입니다. 진행 중인 작업이 있으면 테스트를 재현하고 결과를 알려 주세요. 새로 시작한다면 AI에 작업 설명을 복사해 전달하세요.</p>
<section>${cards}</section>
<h2>기여한 뒤에는</h2><p>제출 전 결과와 공개 범위를 직접 확인하세요. GitHub 제출에는 계정이 필요합니다. 관리자가 출처, 라이선스, 호환성과 테스트를 확인합니다. 채택된 모듈은 기여 이력을 남기고 공개 카탈로그에 추가합니다.</p>
<nav><a href="${guide}">제출 방법 · Contributing</a><a href="solve/tasks.json">AI task list</a><a href="solve/index.json">Module catalog</a></nav>
<script type="module">
for(const button of document.querySelectorAll('.brief')){
 const details=button.nextElementSibling
 button.onclick=async()=>{
  try{await navigator.clipboard.writeText(details.querySelector('p').textContent);button.textContent='복사 완료 · Copied'}
  catch{details.open=true;button.textContent='아래 설명을 직접 복사하세요'}
 }
}
</script>`))
 return base+'community.html'
}
