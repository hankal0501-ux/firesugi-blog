'use strict';
const owner = 'hankal0501-ux';
const repository = owner + '/firesugi-blog';
const title = '[피클→Sky] 작업명령';
const el = id => document.getElementById(id);
const form = el('form');
const input = el('cmd');
let page = 1;
let count = 0;
let busy = false;
let issueNumbers = new Set();

form.addEventListener('submit', event => {
  event.preventDefault();
  const body = input.value.trim();
  if (!body) {
    input.setCustomValidity('작업 내용을 입력하세요.');
    input.reportValidity();
    return;
  }
  const target = new URL('https://github.com/' + repository + '/issues/new');
  target.search = new URLSearchParams({title, body}).toString();
  window.open(target.href, '_blank', 'noopener,noreferrer');
});
input.addEventListener('input', () => input.setCustomValidity(''));

function appendIssue(issue) {
  const article = document.createElement('article');
  const link = document.createElement('a');
  link.href = 'https://github.com/' + repository + '/issues/' + issue.number;
  link.textContent = '명령 #' + issue.number;
  const time = document.createElement('time');
  time.dateTime = issue.created_at;
  time.textContent = ' · ' + new Date(issue.created_at).toLocaleString('ko-KR');
  const text = document.createElement('p');
  text.textContent = issue.body || '(본문 없음)';
  article.append(link, time, text);
  el('list').append(article);
}
async function refresh(reset) {
  if (busy) return;
  busy = true;
  el('reload').disabled = el('more').disabled = true;
  el('status').textContent = '불러오는 중…';
  try {
    const url = new URL('https://api.github.com/repos/' + repository + '/issues');
    url.search = new URLSearchParams({creator:owner,state:'open',sort:'created',direction:'desc',per_page:'100',page:String(reset ? 1 : page)});
    const response = await fetch(url, {cache:'no-store'});
    if (!response.ok) throw Error(String(response.status));
    const issues = await response.json();
    if (!Array.isArray(issues)) throw Error('응답 형식');
    if (reset) {
      page = 1; count = 0; issueNumbers.clear(); el('list').replaceChildren();
    }
    for (const issue of issues) {
      if (!issue.pull_request && issue.user?.login === owner && issue.title === title && Number.isSafeInteger(issue.number) && !issueNumbers.has(issue.number)) {
        appendIssue(issue);
        issueNumbers.add(issue.number); count++;
      }
    }
    page++;
    const more = (response.headers.get('link') || '').includes('rel="next"');
    el('more').hidden = !more;
    el('status').textContent = count ? '표시된 명령 ' + count + '건' : (more ? '이 구간에 명령이 없습니다. 이전 명령을 확인하세요.' : '등록된 열린 명령이 없습니다.');
  } catch (e) {
    el('status').textContent = '목록을 불러오지 못했습니다. 잠시 후 새로고침하세요. (' + e.message + ')';
  } finally {
    busy = false; el('reload').disabled = el('more').disabled = false;
  }
}
el('reload').onclick = () => refresh(true);
el('more').onclick = () => refresh(false);
refresh(true);
