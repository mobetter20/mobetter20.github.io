const $=s=>document.querySelector(s),root=$('#piece'),notes=$('#notes');
const labels={scale:'How many do they sell?',family:'Who owns Tetra Pak?',shape:'Why “Tetra”?',shelf:'Check the supermarket',missing:'Back to breakfast'};
const back='<footer><button data-act="back">Back</button><button data-act="sources">Sources</button></footer>';
let current='open',path=[],tableBack=new Set(),shelfBack=new Set(),finished=false,firstTurn=0,elapsed=0,watch=null,reveal=null;
const shelfOrder=[0,7,9,5,3,1,2,8,4,6],supplied=i=>[0,1,2,6].includes(i);
function frame(id,copy,foot=back,kind=''){
 root.innerHTML='<section id="'+id+'" class="'+kind+'"><div class="content">'+copy+'</div>'+foot+'</section>';
 window.scrollTo(0,0);
 const h=root.querySelector('h1');h.tabIndex=-1; h.focus({preventScroll:true});
}
function table(end){
 return '<figure class="table'+(end?' finished':'')+'" aria-label="'+(end?'You have finished your cereal. You are inspecting the undersides of three cartons with a magnifying glass.':'With a spoonful of cereal halfway to your mouth, you look at the milk, juice and soy drink.')+'"><div class="lineup">'+[0,1,2].map(i=>carton(i,true,end||tableBack.has(i),end)).join('')+'</div></figure>';
}
function mainButton(a,t){return '<button class="primary" data-act="'+a+'">'+t+'</button>'}
function choices(keys){
 return '<div class="ask">'+keys.map(x=>'<button data-act="'+x+'"'+(x==='missing'?' class="home"':'')+'>'+labels[x]+'</button>').join('')+'</div>';
}
function opening(){
 frame('opening','<h1>You’ve read the entire milk carton.</h1>'+table(false)+'<div aria-live="polite" class="hand" id="thought"></div>'+mainButton('turn',''), '');
 announce();
}
function announce(){
 const n=tableBack.size,missing=[0,1,2].find(i=>!tableBack.has(i));
 $('#thought').textContent=['Even the bottom?','Tetra Pak.','Tetra Pak again.','All three?'][n];
 const action=$('#opening .primary');
 action.innerHTML=n===3?labels.shelf:['Check underneath','Check the orange juice','Check the soy milk'][missing];
 document.querySelectorAll('.table .pack').forEach((b,i)=>b.classList.toggle('ready',!n&&i===missing));
}
function turn(b,flip,delay=0){
 b.classList.remove('ready');b.style.setProperty('--wait',delay+'ms');
 b.classList.toggle('flipped',flip);b.setAttribute('aria-pressed',String(flip));
 const id=Number(b.dataset.carton);
 b.setAttribute('aria-label',packs[id][0]+(flip?' carton. '+(current==='open'||supplied(id)?'Tetra Pak.':'Other supplier.')+' Stand upright.':' carton. Check underneath.'));
}
function breakfastFlip(i){
 if(!firstTurn)firstTurn=Date.now();
 const b=$('[data-carton="'+i+'"]'),flip=!tableBack.has(i);
 if(flip)tableBack.add(i);else tableBack.delete(i);
 turn(b,flip);announce();
}
function market(){
 const row=a=>'<div class="shelfrow">'+a.map(i=>carton(i,supplied(i),shelfBack.has(i))).join('')+'</div>';
 frame('market','<h1>Ten different drinks.</h1><div class="shelves">'+row(shelfOrder.slice(0,5))+row(shelfOrder.slice(5))+'</div><div id="explain" aria-live="polite"></div>',back,'shelf');
 showCount();
}
function showCount(){
 const n=shelfBack.size,all=n===10;
 $('#market h1').textContent=all?'Four out of ten.':'Ten different drinks.';
 $('#explain').innerHTML=all?'<p>In 2023, Tetra Pak accounted for an estimated <mark>40%</mark> of global aseptic packaging sales by volume.</p>'+mainButton('scale','How many packages?'):
 '<p>'+(n?'Tetra Pak on '+[...shelfBack].filter(supplied).length+' of '+n+' checked.':'How many have that little triangle underneath?')+'</p>'+mainButton('all',(n?'Check the rest':'Check all ten'));
}
function inspect(i){
 if(finished)return;
 if(shelfBack.has(i))shelfBack.delete(i);else shelfBack.add(i);
 turn($('[data-carton="'+i+'"]'),shelfBack.has(i));
 if(shelfBack.size===10)waitForShelf(510);else showCount();
}
function waitForShelf(ms){
 finished=true;
 const a=$('#explain button');a.disabled=true;
 reveal=setTimeout(()=>{finished=false;showCount();$('#explain button').focus({preventScroll:true})},matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms);
}
function allAround(){
 if(finished)return;
 let j=0;
 for(const i of shelfOrder)if(!shelfBack.has(i)){
  shelfBack.add(i);turn($('[data-carton="'+i+'"]'),true,j++*77);
 }
 waitForShelf(510+77*(j-1));
}
function tick(){
 const seconds=Math.max(0,Math.floor((Date.now()-firstTurn)/1000));
 $('#total').textContent=Math.round(seconds*174e9/31536000).toLocaleString('en-US');
 $('#elapsed').textContent=seconds<60?seconds+'s':Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s';
}
function scale(){
 frame('world','<h1>How many packages?</h1><div class="stat"><strong class="big">174 billion</strong><p>packages sold by Tetra Pak in 2025, across 160+ countries.</p></div><div class="stat"><small>At that pace, since your first tap…</small><div class="count" id="total"></div><small>packages in <span id="elapsed"></span> · about 5,500 a second</small></div>'+mainButton('line','How do they fill that many?'),back,'detail');
 tick();watch=setInterval(tick,500);
}
function others(keys){
 const a=keys.filter(k=>!path.includes(k));return choices([...a,'missing'])
}
function shape(){
 frame('shape','<h1>Why “Tetra”?</h1><p>In 1944, Erik Wallenberg worked out how to make a four-sided carton from a tube.</p><div class="seal" id="demo"></div><p id="cream" aria-live="polite"></p>',back,'detail');
 fold(lastFold);
}
function fold(n){
 lastFold=n;
 const panels=[
 '<path d="M23 23V91Q58 111 93 91V23" fill="#d8ecff"/><ellipse cx="58" cy="23" rx="35" ry="11" fill="white"/><path d="M31 36V85" stroke="white" stroke-width="5"/>',
 '<path d="M22 25Q25 61 15 94H101Q90 61 94 25Z" fill="#d8ecff"/><ellipse cx="58" cy="25" rx="36" ry="11" fill="white"/><path d="M15 94H101V101H15Z" fill="#9dcafa"/>',
 '<path d="M13 82L49 13L99 37L109 98Z" fill="#e0f0ff"/><path d="M49 13L99 37L109 98Z" fill="#91bbe7"/><path d="M13 82L109 98L108 105L12 89Z" fill="#7ca8d7"/><path d="M49 13L52 6L102 30L99 37Z" fill="#b6d4f5"/><text x="49" y="71" stroke="none" text-anchor="middle" transform="rotate(10 49 71)" style="font:700 17px Hand" fill="#33466c">Cream</text>'];
 $('#demo').innerHTML='<svg aria-hidden="true" viewBox="0 0 118 112" stroke="#282330" stroke-width="2.6" stroke-linejoin="round">'+panels[n]+'</svg><button data-act="fold" data-phase="'+((n+1)%3)+'">'+['Seal one end','Seal the other at 90°','Try again'][n]+'</button>';
 $('#cream').textContent=['How do you turn a tube into a carton with four triangular faces?','Now pinch the other end shut at right angles to the first seal.','A tetrahedron. That’s the “Tetra” in Tetra Pak. The first packs held 100 ml of cream.'][n];
 let c=$('#nextshape'); if(!c){c=document.createElement('div'); c.id='nextshape'; $('#shape .content').append(c)}
 c.innerHTML=n===2?mainButton('cube','But how do you stack them?'):''
}
function ending(){
 frame('ending',table(true)+'<h1 class="hand">An Accidental Education</h1>','<footer><button data-act="back">Back</button><button data-act="restart">Read again</button></footer>');
}
function go(next){
 runId++;clearTimeout(reveal);finished=false;clearInterval(watch);
 if(next==='restart'){phase=0;cycleNumber=0;lastFold=0;assembled=false;path=[];shelfBack.clear();tableBack.clear();firstTurn=0;next='open'}
 else if(next==='back')next=path.pop()||'open';
 else path.push(current);
 current=next;
 ({open:opening,shelf:market,scale,line,order,contract,ruling,shape,cube,family,missing,code,finish:ending})[current]();
}
root.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-carton')){(current==='open'?breakfastFlip:inspect)(Number(b.dataset.carton));return}
 const a=b.dataset.act;
 if(a==='turn'){if(tableBack.size===3)go('shelf');else breakfastFlip([0,1,2].find(i=>!tableBack.has(i)))}
 else if(a==='operate')operate();
 else if(a==='again'){cycleNumber=0;lineState(0)}
 else if(a==='rival'||a==='original'){choice=a;go('contract')}
 else if(a==='fit')fit();
 else if(a==='back'&&current==='line'&&phase>0){runId++;cycleNumber=phase>=4?1:0;lineState(phase-1)}
 else if(a==='all')allAround();
 else if(a==='fold'){fold(+b.dataset.phase);$('#demo button').focus({preventScroll:true})}
 else if(a==='enlarge')$('#archive').showModal();
 else if(a==='sources'){notes.showModal();notes.scrollTop=0}
 else go(a)
});
$('#close').onclick=()=>notes.close();
$('#dismiss').onclick=()=>$('#archive').close();
document.querySelectorAll('dialog a').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
opening();
