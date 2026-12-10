/* 생활 물건은 이름과 그림을 함께 보여 주어 작은 그림을 해석하는 부담을 줄인다. */
window.Games.objectuse = (function () {
  'use strict';
  var id = 'objectuse', title = T('어디에 쓰는 물건일까요?');
  var order = ['step1','step2','easy','normal','hard'];
  var labels = ['첫걸음','가볍게','쉬움','보통','어려움'];
  var photos = {
    빗:'comb', 숟가락:'spoon', 우산:'umbrella', 모자:'cap', 열쇠:'key',
    가위:'scissors', 연필:'pencil', 안경:'glasses', 망치:'hammer', 손전등:'torch',
    칫솔:'toothbrush', 비누:'soap', 양말:'socks', 장갑:'gloves', 목도리:'scarf',
    포크:'fork', 젓가락:'chopsticks', 자:'ruler', 붓:'brush', 종이:'paper',
    실:'thread', 바늘:'needle', 치약:'toothpaste', 봉투:'envelope', 우표:'stamp', 못:'nail'
  };
  function picture(name) {
    return '<img alt="" src="/images/objectuse/' + photos[name] + '.jpg">';
  }
  /* 질문, 정답, 함께 보여 줄 오답, 다시 도전할 때의 단서 */
  var bank = [
    [
      ['머리를 빗을 때 쓰는 물건은 무엇일까요?','빗','숟가락','촘촘한 살이 머리카락 사이를 지나가요.'],
      ['종이를 자를 때 쓰는 물건은 무엇일까요?','가위','모자','손잡이에 손가락을 넣고 벌렸다 오므려요.'],
      ['잠긴 문을 열 때 쓰는 물건은 무엇일까요?','열쇠','양말','문에 꽂고 돌리는 물건이에요.'],
      ['국물을 떠먹을 때 쓰는 물건은 무엇일까요?','숟가락','연필','끝이 오목해서 국물을 담을 수 있어요.']
    ],[
      ['비를 막으려고 펼치는 물건은 무엇일까요?','우산','모자 목도리','손잡이를 잡고 머리 위로 펼쳐요.'],
      ['어두운 길을 손에 들고 비추는 물건은 무엇일까요?','손전등','열쇠 자','앞쪽에서 밝은 빛이 나요.'],
      ['추운 날 손에 끼는 물건은 무엇일까요?','장갑','양말 목도리','손가락을 넣을 자리가 있어요.'],
      ['이를 닦을 때 손에 쥐는 솔은 무엇일까요?','칫솔','비누 빗','작은 솔에 치약을 짜서 써요.']
    ],[
      ['국물을 흘리지 않고 떠먹을 도구를 골라 주세요.','숟가락','포크 젓가락','가운데가 오목하고 틈이 없어요.'],
      ['종이에 곧은 선을 그으려고 길이를 잽니다. 무엇을 댈까요?','자','붓 연필','길이를 읽는 눈금이 있어요.'],
      ['그림에 물감을 묻혀 칠할 도구는 무엇일까요?','붓','연필 자','끝에 부드러운 털이 모여 있어요.'],
      ['면을 두 막대 사이에 집어 올릴 도구는 무엇일까요?','젓가락','포크 숟가락','길고 가느다란 막대 두 개가 한 벌이에요.']
    ],[
      ['단추 구멍으로 실을 통과시키려 합니다. 실을 어디에 꿸까요?','바늘','가위 연필 자','끝에 실을 꿰는 작은 귀가 있어요.'],
      ['메모가 길어 종이를 반으로 잘라 나누려고 합니다. 무엇을 집을까요?','가위','연필 자 봉투','두 날 사이에 종이를 놓아요.'],
      ['책상에 놓인 못을 나무판에 박으려고 합니다. 무엇을 들까요?','망치','열쇠 자 손전등','단단한 머리로 못을 두드려요.'],
      ['외출하려는데 목이 시립니다. 목에 둘러 감을 것은 무엇일까요?','목도리','모자 장갑 양말','길게 펼쳤다가 목에 둘러요.']
    ],[
      ['쓴 편지를 우체통에 넣으려 합니다. 편지를 담을 것과 겉에 붙일 것을 고르세요.','봉투 우표','자 양말','편지를 봉한 뒤 우편 요금을 냈다는 표시를 붙여요.'],
      ['떨어진 단추를 다시 달려고 합니다. 서로 꿰어서 쓰는 두 가지를 고르세요.','바늘 실','망치 열쇠','작은 귀에 가느다란 줄을 꿰어요.'],
      ['식사 후 이를 닦으려고 합니다. 솔과 그 위에 짜는 것을 고르세요.','칫솔 치약','빗 비누','입 안에서 함께 쓰는 두 가지예요.'],
      ['손으로 메모를 남기려고 합니다. 글씨를 쓸 도구와 쓸 바탕을 고르세요.','연필 종이','자 가위','종이 위에 글씨를 쓰는 모습을 떠올려 보세요.']
    ]
  ];
  var levels = {}, root, s;
  order.forEach(function(k,i){levels[k]={step:i+1,name:T(labels[i]),note:T(bank[i][0][0])};});
  function mix(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),v=a[i];a[i]=a[j];a[j]=v;}return a;}
  function question(l,i){var r=bank[l][i];return {text:T(r[0]),answers:r[1].split(' '),choices:mix((r[1]+' '+r[2]).split(' ')),hint:T(r[3])};}
  function stop(){if(window.speechSynthesis) window.speechSynthesis.cancel();}
  function save(){Store.saveSession(id,s);}
  function begin(l){stop();s={l:l,qs:mix([0,1,2,3]).map(function(i){return question(l,i);}),at:0,picks:[],done:false,msg:''};save();draw();}
  function button(parent,text,handler){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=handler;parent.appendChild(b);return b;}
  function menu(){
    stop();root.innerHTML='<h2>'+T('난이도를 골라 주세요.')+'</h2><p>'+T('시간 제한 없이 네 문제를 풉니다.')+'</p>';
    order.forEach(function(k,i){button(root,T('{n}단계',{n:i+1})+' · '+T(labels[i]),function(){begin(i);});});
  }
  function draw(){
    var q=s.qs[s.at],multi=q.answers.length>1;
    root.innerHTML='<header><strong>'+T('{n}단계',{n:s.l+1})+' · '+T(labels[s.l])+'　'+T('{n} / 4 문제',{n:s.at+1})+'</strong><h2>'+q.text+'</h2></header>';
    if(window.speechSynthesis && window.SpeechSynthesisUtterance)button(root,T('질문 듣기'),function(){stop();var u=new SpeechSynthesisUtterance(q.text);u.lang='ko-KR';u.rate=.85;window.speechSynthesis.speak(u);});
    if(multi){var p=document.createElement('p');p.textContent=T('두 가지를 고른 뒤 정답을 확인하세요. 다시 누르면 선택이 풀립니다.');root.appendChild(p);}
    var grid=document.createElement('div');grid.className='ou-grid';root.appendChild(grid);
    var feedback=document.createElement('p');feedback.setAttribute('role','status');root.appendChild(feedback);
    var check;
    function update(){
      Array.from(grid.children).forEach(function(b,i){var on=s.picks.indexOf(q.choices[i])>=0;b.setAttribute('aria-pressed',String(on)); b.querySelector('small').textContent=on?T('선택'):' ';b.disabled=s.done;});
      feedback.textContent=s.msg;
      if(check)check.disabled=s.done||s.picks.length!==2;
      save();
    }
    function judge(){
      s.done=q.answers.every(function(a){return s.picks.indexOf(a)>=0;});
      s.msg=s.done?T('정답입니다!')+' '+q.answers.map(function(a){return T(a);}).join(', '):T('다시 골라 보세요.')+' '+q.hint;
      if(!s.done)s.picks=[];update();if(s.done)nextButton();
    }
    q.choices.forEach(function(a){var b=button(grid,'',function(){if(!multi){s.picks=[a];judge();return;}var i=s.picks.indexOf(a);if(i>=0)s.picks.splice(i,1);else if(s.picks.length<2)s.picks.push(a);else {s.msg=T('바꾸려면 선택한 그림을 먼저 눌러 주세요.');update();return;}s.msg=T('{n}개 선택',{n:s.picks.length});update();});
      b.innerHTML='<span class="ou-picture">'+picture(a)+'</span><b>'+T(a)+'</b><small></small>';});
    if(multi)check=button(root,T('정답 확인'),judge);
    function nextButton(){button(root,s.at===3?T('결과 보기'):T('다음 문제'),function(){
      stop();if(s.at<3){s.at++;s.picks=[];s.done=false;s.msg='';save();draw();return;}
      var score=1000+[0,0,0,100,250][s.l];Store.addRecord({game:id,score:score,difficulty:T(labels[s.l]),detail:{rounds:4}});Store.clearSession(id);root.innerHTML='<h2>'+T('네 문제를 모두 마치셨습니다.')+'</h2><p>'+T('{n}점',{n:score})+'</p>';button(root,T('다시 하기'),menu);
    });}
    update();if(s.done)nextButton();
    var nav=document.createElement('div');nav.className='ou-nav';root.appendChild(nav);
    if(s.l>0)button(nav,T('이전 단계'),function(){begin(s.l-1);});
    if(s.l<4)button(nav,T('다음 단계'),function(){begin(s.l+1);});
  }
  return {id:id,name:title,tagline:T('생활 속 물건의 쓰임을 떠올려 보세요.'),langs:['ko'],modes:['care'],levels:levels,levelOrder:order,
    rules:{title:title,lines:[[T('하는 법'),T('질문에 맞는 물건을 골라 주세요.')]]},picture:picture,
    makeForPrint:function(k){
      var l=Math.max(0,order.indexOf(k)), q=question(l,Math.floor(Math.random()*4));
      var extra=mix(['우표','칫솔','열쇠','망치','양말','빗','손전등','봉투','가위'].filter(function(name){
        return q.choices.indexOf(name)<0;
      }));
      q.choices=mix(q.choices.concat(extra.slice(0,(l<2?4:6)-q.choices.length)));
      return q;
    },
    hasProgress:function(){return !!Store.getSession(id);},mount:function(el){el.innerHTML='<section class="ou-game"></section>';root=el.firstChild;s=Store.getSession(id);if(s)draw();else menu();},unmount:stop};
})();
