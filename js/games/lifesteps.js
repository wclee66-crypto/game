/* 한 장면을 크게 보여 주고, 이어질 행동을 사진으로 고른다. */
window.Games.lifesteps = (function () {
  'use strict';
  var id = 'lifesteps', name = T('다음에는 뭘 할까요?');
  var stories = [
    ['귤을 접시에 담아요', '귤을 준비해요', '껍질을 벗겨요', '귤을 한 쪽씩 나눠요', '접시에 담아요'],
    ['편지를 부쳐요', '편지에 글을 써요', '편지를 접어요', '봉투에 넣어요', '우체통에 넣어요'],
    ['수건을 빨아 정리해요', '수건을 물에 빨아요', '물기를 짜요', '빨랫줄에 널어요', '마른 수건을 개어 놓아요'],
    ['화분에 씨앗을 심어요', '화분에 흙을 담아요', '씨앗을 놓아요', '흙을 덮어요', '물을 줘요']
  ];
  var order = ['step1','step2','easy','normal','hard'];
  var labels = ['첫걸음','가볍게','쉬움','보통','어려움'];
  var notes = ['두 사진 중 다음 행동 하나를 골라요.', '세 사진 중 다음 행동 하나를 골라요.', '같은 활동의 사진을 보고 바로 다음 행동을 골라요.', '두 장면 사이에 빠진 행동을 골라요.', '이어질 두 행동을 차례대로 골라요.'];
  var levels = {}, root, state;
  order.forEach(function(k,i){levels[k]={step:i+1,name:T(labels[i]),note:T(notes[i])};});
  function shuffle(list) {
    var result=list.slice();
    for(var i=result.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var v=result[i];result[i]=result[j];result[j]=v;}
    return result;
  }
  function caption(n){return T(stories[Math.floor(n/4)][1+n%4]);}
  function photo(n){return '<span class="ou-picture"><img alt="" src="/images/lifesteps/'+n+'.jpg"></span><b>'+caption(n)+'</b>';}
  function make(l,story){
    var base=4*story, offset=Math.floor(Math.random()*(l>=3?2:3)), start=base+offset;
    var answers=l===4?[start+1,start+2]:[start+1];
    var others=[base,base+1,base+2,base+3].filter(function(n){return n!==start && answers.indexOf(n)<0 && !(l===3 && n===start+2);});
    var foreign=shuffle([0,1,2,3].filter(function(k){return k!==story;})).map(function(k){return k*4+Math.floor(Math.random()*4);});
    var choices=l<2?answers.concat(foreign.slice(0,l+1)):answers.concat(shuffle(others),l>=3?foreign.slice(0,1):[]);
    return {story:story,start:start,end:l===3?start+2:null,answers:answers,choices:shuffle(choices)};
  }
  function prompt(l){return T(l===4?'다음 두 행동을 순서대로 눌러 주세요.':l===3?'두 장면 사이에는 무엇을 할까요?':'바로 다음에는 무엇을 할까요?');}
  function save(){Store.saveSession(id,state);}
  function stop(){if(window.speechSynthesis)window.speechSynthesis.cancel();}
  function button(parent,label,fn){var el=document.createElement('button');el.className='btn';el.type='button';el.textContent=label;el.onclick=fn;parent.appendChild(el);return el;}
  function menu(){
    root.innerHTML='<h2>'+T('난이도를 골라 주세요.')+'</h2><p>'+T('시간 제한 없이 네 문제를 풉니다.')+'</p>';
    order.forEach(function(k,i){button(root,T('{n}단계',{n:i+1})+' · '+T(labels[i]),function(){begin(i);});});
  }
  function begin(l){stop();state={l:l,round:0,questions:shuffle([0,1,2,3]).map(function(k){return make(l,k);}),picks:[],done:false,msg:''};draw();}
  function scene(label,n){return '<figure><figcaption>'+T(label)+'</figcaption>'+photo(n)+'</figure>';}
  function draw(){
    var l=state.l,q=state.questions[state.round],multi=l===4;
    root.innerHTML='<strong>'+T('{n}단계',{n:l+1})+' · '+T(labels[l])+'　'+T('{n} / 4 문제',{n:state.round+1})+'</strong><h2>'+T(stories[q.story][0])+'</h2><div class="ls-scenes">'+scene('지금 장면',q.start)+(q.end!==null?scene('나중 장면',q.end):'')+'</div><h3>'+prompt(l)+'</h3>';
    if(window.speechSynthesis && window.SpeechSynthesisUtterance)button(root,T('질문 듣기'),function(){
      stop();var u=new SpeechSynthesisUtterance([T(stories[q.story][0]),caption(q.start),q.end!==null?T('나중 장면')+' '+caption(q.end):'',prompt(l)].join('. '));u.lang='ko-KR';u.rate=.85;window.speechSynthesis.speak(u);
    });
    var grid=document.createElement('div');grid.className='ou-grid';root.appendChild(grid);
    var feedback=document.createElement('p');feedback.setAttribute('role','status');
    q.choices.forEach(function(n){var el=button(grid,'',function(){
      if(!multi){state.picks=[n];judge();return;}
      var at=state.picks.indexOf(n);
      if(at>=0)state.picks.splice(at,1);
      else if(state.picks.length<2)state.picks.push(n);
      else {state.msg=T('바꾸려면 선택한 사진을 먼저 눌러 주세요.');update();return;}
      state.msg=state.picks.map(caption).join(' → ');update();
    });el.innerHTML=photo(n)+'<small></small>';});
    root.appendChild(feedback);
    var check=multi?button(root,T('정답 확인'),judge):null;
    var next=button(root,state.round<3?T('다음 문제'):T('결과 보기'),advance);
    var nav=document.createElement('div');nav.className='ou-nav';root.appendChild(nav);
    if(l>0)button(nav,T('이전 단계'),function(){begin(l-1);});
    if(l<4)button(nav,T('다음 단계'),function(){begin(l+1);});
    function judge(){
      state.done=q.answers.every(function(n,i){return state.picks[i]===n;});
      state.msg=state.done?T('정답입니다!')+' '+q.answers.map(caption).join(' → '):T('다시 골라 보세요.')+' '+T('먼저 할 일은 “{action}”입니다.',{action:caption(q.answers[0])});
      if(!state.done)state.picks=[];update();
    }
    function update(){
      Array.from(grid.children).forEach(function(el,i){var at=state.picks.indexOf(q.choices[i]);el.disabled=state.done;el.setAttribute('aria-pressed',String(at>=0));el.querySelector('small').textContent=at<0?'':T('{n}번째 선택',{n:at+1});});
      feedback.textContent=state.msg;next.style.display=state.done?'':'none';if(check)check.disabled=state.done||state.picks.length!==2;save();
    }
    function advance(){
      stop();if(state.round<3){state.round++;state.picks=[];state.msg='';state.done=false;draw();return;}
      var score=1000+[0,0,0,100,250][l];Store.addRecord({game:id,score:score,difficulty:T(labels[l]),detail:{rounds:4}});Store.clearSession(id);
      root.innerHTML='<h2>'+T('네 문제를 모두 마치셨습니다.')+'</h2><p>'+T('{n}점',{n:score})+'</p>';button(root,T('다시 하기'),menu);
    }
    update();
  }
  return {id:id,name:name,tagline:T('생활 속 장면을 보고 다음 행동을 골라 보세요.'),langs:['ko'],modes:['care'],levels:levels,levelOrder:order,
    rules:{title:name,lines:[[T('하는 법'),T('생활 속 장면을 보고 다음 행동을 골라 보세요.')]]},
    photo:photo,caption:caption,prompt:prompt,scene:scene,makeForPrint:function(k){
      var l=order.indexOf(k), story=Math.floor(Math.random()*4), q=make(l,story);
      var extra=[];
      stories.forEach(function(_,i){
        if(i!==story) [0,1,2,3].forEach(function(step){
          var n=i*4+step;
          if(q.choices.indexOf(n)<0) extra.push(n);
        });
      });
      q.choices=shuffle(q.choices.concat(shuffle(extra).slice(0,(l<2?4:6)-q.choices.length)));
      return q;
    },
    hasProgress:function(){return !!Store.getSession(id);},mount:function(el){el.innerHTML='<section class="ou-game ls-game"></section>';root=el.firstChild;state=Store.getSession(id);if(state)draw();else menu();},unmount:stop};
})();
