const fs = require('fs');
const path = require('path');
function rows(file) {
  return fs.readFileSync(path.join(__dirname, file + '.txt'), 'utf8').trim().split(/\r?\n/).filter(line => !line.startsWith('#')).map(line => line.split('|'));
}
const activities = Object.fromEntries(rows('activities').map(([id,...parts]) => [id,parts]));
const workshops = Object.fromEntries(rows('workshops').map(([id,...parts]) => [id,parts]));
const practiceNotes = Object.fromEntries(rows('practice'));
const questions = Object.fromEntries(rows('questions').map(([id,...pair]) => [id,pair]));
const columns = rows('columns');
function guide(id) {
  const [example,reason,tip,q1,a1,q2,a2] = activities[id];
  const [practice,group] = workshops[id];
  return '<section class="editorial" id="activity-guide"><h2>처음 해 보시는 분께</h2><p>'+example+'</p><h3>어떤 능력을 쓰나요?</h3><p>'+reason+'</p><h3>한 걸음씩 연습하기</h3><p>'+practice+'</p><h3>가족이나 센터에서 함께할 때</h3><p>'+tip+'</p><p>'+group+'</p><h3>다음 판에서 해 볼 일</h3><p>'+practiceNotes[id]+'</p><h3>자주 묻는 질문</h3><h4>'+q1+'</h4><p>'+a1+'</p><h4>'+q2+'</h4><p>'+a2+'</p><h4>'+questions[id][0]+'</h4><p>'+questions[id][1]+'</p></section>';
}
function column(row,names) {
  const [id,title,summary,h1,p1,h2,p2,h3,p3,related,key] = row;
  const exercises = related.split(',').map(id => '<h3><a href="/'+id+'/">'+names[id]+'</a></h3><p>'+activities[id][0]+'</p><p>'+workshops[id][0]+'</p>').join('');
  return '<article class="editorial"><h1>'+title+'</h1><p class="doc__lead">'+summary+'</p><h2>'+h1+'</h2><p>'+p1+'</p><h2>'+h2+'</h2><p>'+p2+'</p><h2>'+h3+'</h2><p>'+p3+'</p><h2>직접 해 보는 세 가지 활동</h2>'+exercises+'<aside><h2>기억할 점</h2><p>'+key+'</p></aside></article>';
}
const trust = {
 about:['사이트 소개','새록은 회원가입 없이 화면으로 놀거나 종이에 출력해 함께 풀 수 있는 무료 두뇌 활동 공간입니다.','<h2>새록을 만든 이유</h2><p>어르신이 혼자서도 첫 문제를 시작하고, 가족이나 주간보호센터에서는 같은 활동을 종이로 나눌 수 있도록 만들었습니다. 이름에는 기억이 새록새록 떠오르기를 바라는 마음을 담았습니다.</p><h2>오늘 하고 싶은 방식으로</h2><p><a href="/?mode=care">어르신 인지 훈련</a>에서는 큰 글씨로 천천히 시작하세요. <a href="/print/">무료 A4 활동지</a>에서는 수준에 맞는 문제지를 고를 수 있습니다. 기록은 사용하신 기기에 저장됩니다.</p>'],
 terms:['이용약관','새록의 무료 게임, 활동지 인쇄, 자료 이용 범위와 운영 기준을 안내합니다.','<h2>무료 이용과 활동지</h2><p>누구나 게임을 이용하고 활동지를 출력할 수 있습니다. 가정에서 함께 풀거나 센터에서 참여자에게 인쇄물을 나누어 드릴 수 있습니다. 새록 활동지를 판매하거나 다른 사이트에 묶음으로 다시 게시하려면 먼저 운영자에게 문의해 주세요.</p><h2>저작권과 외부 자료</h2><p>외부 병원, 공공기관, 영상 채널의 자료는 해당 제공자의 이용 조건을 따릅니다. 링크를 따라가서 원문과 이용 범위를 확인해 주세요.</p><h2>게임 기록과 건강 정보</h2><p>게임 점수는 그날 해당 문제를 푼 기록입니다. 진단이나 치료 결정을 위해서는 의료진의 평가가 필요합니다. 기기를 바꾸거나 브라우저 데이터를 지우기 전에는 설정에서 기록을 내보내 보관하세요.</p>'],
 contact:['문의하기','게임 오류, 인쇄 문제, 활동지 문구에 대한 의견을 새록 운영자에게 보내실 수 있습니다.','<h2>어떤 화면에서 겪으셨나요?</h2><p>게임 이름, 사용한 기기, 누른 단추와 그다음에 보인 화면을 알려주세요. 인쇄 문제라면 종이 크기와 잘린 위치를 적어 주시면 도움이 됩니다. 참여자의 이름이나 건강기록은 적지 마세요.</p><a class="doc__cta" href="/?contact=1#home">문의 양식 열기</a><p>입력한 내용은 Web3Forms를 통해 운영자에게 전달됩니다. <a href="/privacy/">문의 내용 처리 안내</a></p>']
};
module.exports = {activities, guide, columns, column, trust};
