const traps=[
 ['all-or-nothing','It feels like there are only two outcomes, perfect or ruined.','What would “good enough” look like here?'],
 ['overgeneralization','One bad experience starts to sound like a rule.','Can you think of a time it went differently?'],
 ['mind-reading','You’re filling in what someone else thinks.','What do you actually know about what they think?'],
 ['fortune-telling','A prediction starts to feel like a fact.','What else could happen?'],
 ['catastrophizing','The worst possibility is taking up the whole picture.','If that happened, what could you do next?'],
 ['emotional reasoning','A feeling starts to count as proof.','What else do you know about the situation?'],
 ['labeling','One thing you did becomes a verdict on who you are.','How would you describe just what happened?'],
 ['should statements','A rule about how things should be keeps coming up.','Where did that rule come from?'],
 ['personalization / blame','One person gets all the blame, maybe even you.','What else played a part?']
];
const $=id=>document.getElementById(id);
const sprite=$('sprite'),wall=$('wall'),COLOR='#ed6c5d';
function spriteFrame(a) {
      if (a) {
        return `
          <rect x="3" y="0" width="2" height="2" fill="${COLOR}"/>
          <rect x="2" y="2" width="4" height="1" fill="${COLOR}"/>
          <rect x="2" y="3" width="4" height="2" fill="${COLOR}"/>
          <rect x="3" y="5" width="2" height="2" fill="${COLOR}"/>
          <rect x="2" y="7" width="1" height="3" fill="${COLOR}"/>
          <rect x="5" y="7" width="1" height="3" fill="${COLOR}"/>
        `;
      }
      return `
        <rect x="3" y="0" width="2" height="2" fill="${COLOR}"/>
        <rect x="2" y="2" width="4" height="1" fill="${COLOR}"/>
        <rect x="2" y="3" width="4" height="2" fill="${COLOR}"/>
        <rect x="3" y="5" width="2" height="2" fill="${COLOR}"/>
        <rect x="1" y="7" width="2" height="3" fill="${COLOR}"/>
        <rect x="5" y="7" width="2" height="3" fill="${COLOR}"/>
      `;
    }
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const atWall='calc(46% - var(--unit) * 7 - 2px)';
let busy=false;
function update(){
 $('walk').disabled=!$('thought').value.trim();
 $('go').disabled=!$('response').value.trim();
}
function echoLayout(){
 if($('echo').hidden)return;
 const txt=$('words');
 if(txt.classList.contains('clip'))$('echo').classList.toggle('long',txt.scrollHeight>txt.clientHeight+1);
}
function fold(){
 $('words').classList.add('clip');
 $('expand').setAttribute('aria-expanded','false');
 $('expand').textContent='more';
 echoLayout();
}
function screen(id){
 document.body.dataset.screen=id;
 for(const k of ['write','pick','reply','done'])$(k).hidden=k!==id;
 $('strap').hidden=id!=='write';$('restart').hidden=!['pick','reply'].includes(id);
 $('echo').hidden=!['pick','reply','walking','crossing'].includes(id);
 fold();
 if($(id)&&id!=='write')$(id).querySelector('h2').focus({preventScroll:true});
 window.scrollTo(0,0);
}
function reset(){
 if(busy)return;
 $('thought').value=$('response').value=$('words').textContent=$('answer').textContent='';
 $('example').hidden=false;update();$('status').textContent='';
 for(const btn of $('grid').children)btn.setAttribute('aria-pressed','false');
 sprite.innerHTML=spriteFrame(true);sprite.style.left='2%';wall.classList.remove('up');
 screen('write');
}
function choose(i){
 if(busy)return;

 [...$('grid').children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
 const [label,meaning,prompt]=traps[i]||['your reply','','What would you like to say back to that thought?'];
 $('label').textContent=label;$('meaning').textContent=meaning;$('meaning').hidden=!meaning;
 $('question').textContent=prompt;
 screen('reply');
}
traps.forEach(([label],i)=>{
 const b=document.createElement('button');b.textContent=label;
 b.onclick=()=>choose(i);$('grid').append(b);
});
$('expand').onclick=()=>{
 if($('words').classList.contains('clip')){
  $('words').classList.remove('clip');$('expand').textContent='less';
  $('expand').setAttribute('aria-expanded','true');
 }else{fold();window.scrollTo(0,0)}
};
$('restart').onclick=$('again').onclick=reset;
$('change').onclick=()=>screen('pick');
$('example').onclick=()=>{
 if(!$('thought').value.trim())$('thought').value='They haven’t replied. They must be annoyed with me.';
 update();$('example').hidden=true;
};
for(const id of ['thought','response']){
 $(id).oninput=()=>{update();if(id==='thought')$('example').hidden=!!$('thought').value.trim()};
 $(id).onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&(e.ctrlKey||e.metaKey)){e.preventDefault();$(id==='thought'?'walk':'go').click()}
 };
}
$('skip').onclick=()=>choose(-1);
async function move(to,ms){
 if(reduced.matches){sprite.style.left=to;return}
 let still=true;
 const cycle=setInterval(()=>{still=!still;sprite.innerHTML=spriteFrame(still)},125);
 const anim=sprite.animate([{left:getComputedStyle(sprite).left},{left:to}],{duration:ms,easing:'linear',fill:'forwards'});
 await anim.finished;
 sprite.style.left=to;anim.cancel();
 clearInterval(cycle);sprite.innerHTML=spriteFrame(true);
}
async function travel(cross){
 if(busy)return;
 const value=$(cross?'response':'thought').value.trim();
 if(!value)return;
 busy=true;
 document.activeElement.blur();
 $('status').textContent=cross?'The wall is coming down.':'Walking towards the wall.';
 $('words').textContent='“'+value+'”';
 screen(cross?'crossing':'walking');
 // Let the keyboard close and the viewer settle before the wall moves.
 await delay(reduced.matches?0:320);
 window.scrollTo(0,0);
 const anim=wall.animate(cross?[{transform:'translateY(0)'},{transform:'translateY(105%)'}]:[{transform:'translateY(105%)'},{transform:'translateY(0)'}],{duration:reduced.matches?0:cross?460:240,easing:cross?'ease-in':'ease-out'});
 wall.classList.toggle('up',!cross);
 if(cross)await anim.finished;
 await move(cross?'104%':atWall,cross?1670:1280);
 busy=false;
 $('status').textContent=cross?'The character walked through.':'The character reached the wall.';
 if(cross){
  $('answer').textContent='“'+value+'”';
  $('done').classList.remove('lengthy');
  screen('done');
  $('done').classList.toggle('lengthy',$('again').getBoundingClientRect().bottom>innerHeight-8);
 }
 else screen('pick');
}
$('walk').onclick=()=>travel(false);
$('go').onclick=()=>travel(true);
window.addEventListener('resize',echoLayout);
document.fonts.ready.then(echoLayout);
reset();
