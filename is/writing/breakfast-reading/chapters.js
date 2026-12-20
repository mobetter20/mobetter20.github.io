let phase=0,lastFold=0,choice='',assembled=false;
const again='<button data-act="again" class="again">Run again</button>';
function line(){
 frame('line','<h1></h1>'+lineArt()+'<p class="ex" aria-live="polite"></p><div class="controls"></div>',back,'detail lesson');
 lineState(phase)
}
function lineState(n){
 phase=n;
 const states=[
 ['Where are the empty cartons?','The dairy gets a roll of printed packaging. The machine curls it into a tube and seals the bottom.','Start the machine'],
 ['The milk goes in first.','You’ve got one long tube full of milk. How do you split it into cartons without spilling a drop?','Squeeze the tube'],
 ['One seal, two jobs.','The jaws squeeze the milk aside. Heat seals the top of one carton and the bottom of the next in a single pinch.','Cut through the seal'],
 ['One down.','There’s already milk in the next one. Keep the roll turning and the cartons keep coming.','Run to the end of the roll'],
 ['You’re out of packaging.','At one US plant, a roll made about 29,000 packs. Each new roll meant another sale for the supplier.','Order another roll']
 ];
 const [head,copy,action]=states[n];
 $('#line h1').textContent=head;$('#line .ex').textContent=copy;
 $('#line .controls').innerHTML=mainButton(n===4?'order':'operate',action);
 $('#line footer').innerHTML=back.slice(8,-9).replace('<button data-act="sources">',(n===4?again:'')+'<button data-act="sources">');
 renderLine(n?1:0,n===3||n===4?4:n,n===4);
}
function operate(){
 const a=$('#line .primary');if(!a||a.disabled)return;a.disabled=true;
 const busy=['Forming the tube…','Sealing…','Cutting…','Running…'];
 a.textContent=busy[phase];
 function done(){
  lineState(phase+1);
  $('#line .primary').focus({preventScroll:true})
 }
 if(phase===0)animateFor(2020,t=>renderLine(t,0),done);
 if(phase===1)animateFor(1240,t=>renderLine(t,2),done);
 if(phase===2)animateFor(1620,t=>renderLine(t,3),()=>{cycleNumber++;done()});
 if(phase===3){
  const loops=5;
  animateFor(3950,t=>{
   const z=Math.min(loops-.00001,t*loops),i=Math.floor(z),u=z-i;cycleNumber=i+1;
   if(u<.38)renderLine(u/.38,2);else renderLine((u-.38)/.62,3);
  },()=>{cycleNumber=7;done()})
 }
}
function order(){
 const option=(action,label,col,description)=>`<button class="offer" data-act="${action}"><svg viewBox="0 0 108 92" aria-hidden="true">${roll(54,45,37,0,col)}</svg><b>${label}</b><small>${description}</small></button>`;
 frame('order','<h1>Which roll would you buy?</h1><p>Imagine you’ve bought a Tetra Pak machine for your dairy in 1980s Britain. A rival offers a cheaper roll.</p><div class="offers">'+option('original','Tetra Pak',paper,'Usual price')+option('rival','Another supplier','#b2e5cc','Lower price')+'</div><small>Both rolls fit. Pick one.</small>',back,'detail lesson')
}
function contract(){
 const picked=choice==='rival';
 frame('contract','<h1>'+(picked?'It fits. You can’t use it.':'The contract picked it for you.')+'</h1><div class="paper"><b>Machine purchase agreement</b><em>Cartons</em><p>Only Tetra Pak cartons may be used in this machine.</p><small>Paraphrased from a historical contract</small></div><p>Under some European contracts, you owned the machine. But you had to buy cartons from Tetra Pak or a supplier it picked.</p>'+mainButton('ruling','Was that allowed?'),back,'detail lesson')
}
function ruling(){
 frame('ruling','<h1>The Commission said no.</h1><div class="case"><strong class="big">75 million</strong><small>ECU · European Currency Units</small></div><p>In 1991, the European Commission fined Tetra Pak for abusing its market power. Making machine buyers use its cartons was one reason.</p><p>In 1996, Tetra Pak lost its appeal.</p>'+others(['shape','family']),back,'detail');
}
function family(){
 frame('family','<h1>Who owns Tetra Pak?</h1><figure class="portrait"><button data-act="enlarge" aria-label="Enlarge the Rausing family photograph"><img src="rausing.jpg" alt="Ruben Rausing and his sons inspecting their filling machine."></button><figcaption>Founder Ruben Rausing and his sons with the first prototype.</figcaption></figure><p>Ruben’s grandchildren Kirsten, Finn and Jörn each own a third of Tetra Laval, Tetra Pak’s parent company.</p><div><b class="worth">$11.8 billion each</b><small>Estimated net worth · Forbes, March 2026</small></div>'+others(['shape']),back,'detail')
}
// Six right tetrahedra sharing the body diagonal. Each describes one ordering of x, y, z.
function cubeFrame(t){
 const pieces=[], angle=.71+.49*t, s=Math.sin(angle),c=Math.cos(angle);
 const col=['#bf9ae7','#acd4fb','#77cbb7','#ffd07b','#ff9f98','#c6d889'];
 const zoom=70+41*windowed(t,.42,1);
 const draw=([x,y,z])=>[164+zoom*(c*x-s*z),99+zoom*(.40*(s*x+c*z)-.9165*y),.9165*(s*x+c*z)+.4*y];
 for(let [i,[a,b]] of [[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]].entries()){
  const p=[0,0,0],q=[1,1,1];p[a]=1;q[b]=0;
  const offset=(1-windowed(t,.078*i,.6+.078*i))*.59;
  const pts=[[0,0,0],p,q,[1,1,1]].map(e=>draw(e.map((v,j)=>v-.5+(j===a?offset:j===b?-offset:0))));
  const faces=[];
  for(let k=0;k<4;k++){
   const vs=pts.filter((v,j)=>j!==k);
   const [A,B,C]=vs;
   const d=[B.map((v,j)=>v-A[j]),C.map((v,j)=>v-A[j])];
   const [u,v]=d,n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(n[2]*n.reduce((acc,val,j)=>acc+val*(pts[k][j]-A[j]),0)>=0)continue;
   let coords=vs.map(v=>v.slice(0,2).join(',')).join(' ');
   const lightness=k===3?.34:k===0?.11:.27;
   faces.push('<polygon points="'+coords+'" fill="'+col[i]+'"/><polygon points="'+coords+'" fill="'+(k===3?'white':'#534268')+'" fill-opacity="'+lightness+'"/>');
  }
  pieces.push([pts.reduce((z,v)=>z+v[2],0),faces.join('')]);
 }
 $('#blocks').innerHTML='<g '+pen+'>'+pieces.sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('')+'</g>'
}
function cube(){
 frame('cube','<h1>How do you stack these?</h1><svg id="blocks" role="img" aria-label="Six specially shaped tetrahedra fit together to form a cube." viewBox="0 -12 328 222"></svg><p>Tetra Pak gave a later 65 ml carton slightly different angles. Watch what six of them make.</p>'+mainButton('fit',assembled?'Pull them apart':'Fit them together')+others(['family']),back,'detail lesson');
 cubeFrame(+assembled);cubeCopy()
}
function cubeCopy(){
 $('#cube p').textContent=assembled?'A cube. Six little cartons, with no space left between them.':'Tetra Pak changed the angles for a later 65 ml carton. Watch what six of them make.'
}
function fit(){
 const b=$('[data-act="fit"]');b.disabled=true;
 animateFor(1800,t=>cubeFrame(assembled?1-t:t),()=>{assembled=!assembled;b.textContent=assembled?'Pull them apart':'Fit them together';cubeCopy();b.disabled=false})
}
function missing(){
 frame('missing','<h1>Wait. Where’s the three?</h1>'+table(true)+'<div class="digits" aria-label="Underside of the carton. One, two, blank, four, five."><span>1</span><span>2</span><span class="gap"></span><span>4</span><span>5</span></div><p>One last thing on the bottom of the milk carton.</p>'+mainButton('code','Find the three')+'<button class="skip" data-act="finish">Finish breakfast</button>',back,'detail lesson')
}
function code(){
 let strips='';
 for(let i=0;i<5;i++){
  let x=40+i*49;
  strips+='<g class="'+(i===2?'stripe':'')+'" transform="translate('+x+' 0)"><rect width="47" height="114" y="39" fill="'+(i===2?'#ffedab':'#d7edfc')+'" stroke-width="1.5"/>'+[64,118].map(y=>cow(23,y,.65)+'<path d="M2 '+(y+26)+'h42" stroke-width="1" stroke-dasharray="3 4"/>').join('')+caption(23,178,i+1,22,ink)+'</g>'
 }
 frame('code','<h1>The gap is the code.</h1><svg class="lanes" viewBox="0 0 326 189" aria-label="A wide roll of printed carton material. The third strip is highlighted." '+pen+'><path fill="#deecfc" d="M38 9H287V51H38Z"/><ellipse cx="38" cy="30" rx="9" ry="21" fill="#b9d6ed"/><ellipse cx="287" cy="30" rx="9" ry="21" fill="#a4c7e6"/><path d="M39 18H282" stroke="white" stroke-width="4"/>'+strips+'</svg><p>Some one-litre cartons are printed five across on a wide roll. The missing number tells the factory which strip yours came from.</p><strong class="hand">Yours was in the middle.</strong>'+mainButton('finish','Finish breakfast'),back,'detail lesson')
}
