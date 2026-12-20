// Section through a web-fed filler. Times are illustrative, in slow motion.
const ink='#29212e',paper='#bcdefa',steel='#ded5ed',purple='#694189';
const clip=t=>Math.min(1,Math.max(0,t));
const smooth=t=>(t=clip(t),t*t*(3-2*t));
const windowed=(v,a,b)=>smooth((v-a)/(b-a));
const pen='stroke="'+ink+'" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round"';
function caption(x,y,value,size=17,color=purple){
 return '<text x="'+x+'" y="'+y+'" text-anchor="middle" stroke="none" fill="'+color+'" style="font:700 '+size+'px Hand,cursive">'+value+'</text>'
}
function disk(x,y,r,fill,weight=2){
 return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke-width="'+weight+'"/>'
}
function roll(x,y,r,theta=0,color=paper){
 let svg='<g transform="translate('+x+' '+y+') rotate('+theta+')" '+pen+'>'+disk(0,0,r,color);
 for(let k=r-4;k>10;k-=4)svg+=disk(0,0,k,'none',.7);
 return svg+disk(0,0,8,'#efd19e')+disk(0,0,4,'white',1.4)+'<path stroke="'+ink+'" d="M1 -4V-8"/></g>';
}
function cow(x,y,size){return '<g transform="translate('+x+' '+y+') scale('+size+')" '+pen+' stroke="#342939">'+fruit.cow+'</g>'}
function lineArt(){
 return `<svg role="img" aria-label="A roll of printed packaging feeds a tube around the milk inlet. Two jaws squeeze the tube across the milk, then a blade divides the seal." class="rig" viewBox="0 0 326 246" ${pen} fill="none">
 <defs><clipPath id="walls"><path id="contour"/></clipPath>
 <pattern id="print" patternUnits="userSpaceOnUse" width="50" height="24"><path d="M1 3v17" stroke-width="1" stroke-dasharray="2 3"/>${cow(26,12,.46)}</pattern>
 <pattern id="beltmarks" patternUnits="userSpaceOnUse" width="25" height="16">${disk(12,8,4.5,'white',1.4)}<path d="M10 8h4" stroke-width="1.4"/></pattern></defs>
 <rect x="114" y="225" width="209" height="16" rx="8" fill="${steel}"/><rect x="116" y="225" width="205" height="16" rx="8" fill="url(#beltmarks)" stroke="none"/>
 <g id="web"></g>
 <path d="M135 22Q159 27 191 22L194 55Q166 62 132 55Z" fill="${paper}"/>
 <path d="M135 22Q144 29 145 55M191 22Q182 28 182 55" stroke-width="1.2"/>
 <g id="fluid" clip-path="url(#walls)"><rect x="131" y="46" width="64" height="182" fill="#b3dafb" stroke="none"/>
 <path id="pour" stroke="#fffdef" stroke-width="10"/><path id="dairy" fill="#fffdf2" stroke="#72b2d9" stroke-width="1.45"/>
 <path d="M139 59V228M187 59V228" stroke="#75b8e7" stroke-width="6" opacity=".48"/></g>
 <use href="#contour" fill="none"/>
 <path d="M265 16H176Q155 16 155 37V74Q163 78 171 74V38Q171 32 178 32H265Z" fill="#ddd7e7"/>
 <path d="M258 21H180Q161 21 161 37V69" stroke="white" stroke-width="3"/>
 <rect x="259" y="12" width="10" height="24" rx="2" fill="#a098af"/>
 ${caption(294,30,'Milk',20)}
 <path d="M130 49Q163 59 196 49V60Q163 68 130 60Z" fill="#d5c9ea"/>
 <g id="sealed"></g><g id="out"></g><g id="jaws"></g><g id="callouts"></g>
 </svg>`
}
function renderLine(t,phase,spent=false){
 const svg=$('.rig');if(!svg)return;
 const start=phase===0?t:1, working=phase===3, after=phase===4;
 const feed=working?windowed(t,.47,.99):0, cut=working?windowed(t,.06,.24):0;
 const pinch=phase===2?windowed(t,.2,.83):working?1-windowed(t,.23,.41):0;
 const depth=phase===0?windowed(start,0,.52):1;
 const bottom=phase===0?82+135*depth:working?142+75*feed:217;
 const advance=151*depth+75*(cycleNumber+feed);
 const r=spent?9:Math.max(10,30-cycleNumber*3-feed*3);
 const insert=(id,html)=>{const el=svg.getElementById(id);if(el.prev!==html){el.innerHTML=html;el.prev=html}};
 const draw=(id,d)=>svg.getElementById(id).setAttribute('d',d);
 insert('web',spent?roll(42,38,9)+caption(45,79,'Empty',20):`<path d="M42 8H137Q157 8 157 32L140 34H42Z" fill="${paper}"/>
 <path d="M46 9H137V33H46Z" fill="url(#print)" stroke="none"/>
 ${roll(42,8+r,r,advance*2)}
 `);
 svg.getElementById('print').setAttribute('patternTransform','translate('+advance%50+' 0)');
 svg.getElementById('beltmarks').setAttribute('patternTransform','translate('+(working?windowed(t,.38,.89)*107:0)+' 225)');
 let b=bottom, half=27-25.5*pinch;
 function edge(sign){
   const side=163+sign*27, waist=163+sign*half;
   return pinch>0?`M${side} 54V118 C${side} 128 ${waist} 131 ${waist} 139 V142 ${working?'':`V145 C${waist} 153 ${side} 156 ${side} 166 V${b}`}`:`M${side} 54V${b}`
 }
 let outline;
 if(pinch>0&&!working)outline=edge(-1)+`H190V166C190 156 ${163+half} 153 ${163+half} 145V139C${163+half} 131 190 128 190 118V54Z`;
 else if(pinch>0)outline=edge(-1)+`H${163+half}V139C${163+half} 131 190 128 190 118V54Z`;
 else outline='M136 54V'+b+'H190V54Z';
 draw('contour',outline);
 let milk=phase===0?windowed(t,.48,.98):1;
 let level=b-(b-89)*milk, ripple=3*Math.sin(advance*.096+t*6);
 draw('pour',phase===0&&t<.41?'M163 73':`M163 73V${phase===0?Math.min(level+5,73+windowed(t,.41,.53)*148):level+7}`);
 draw('dairy',`M128 ${level}q17 ${-ripple-5} 34 0t36 0V232H128Z`);
 insert('sealed',`<path d="M${163-(working?half:27)} ${b}h${working?half*2:54}v5h${working?-half*2:-54}Z" fill="#8fc4eb"/>`+
  (pinch>.65?`<path d="M159 137H167V${working?142:147}H159Z" fill="#ffcd5a" stroke-width="1.6"/>`:''));
 const amount=phase===2?windowed(t,0,.8):working?1-windowed(t,.13,.38):0;
 const gap=46-42*amount;
 const jaw=side=>`<g transform="translate(${163+side*gap} 142) scale(${-side} 1)"><path d="M-42 -6H-11V6H-42Z" fill="#9f98af"/><rect x="-26" y="-15" width="20" height="30" rx="4" fill="${steel}"/><path d="M-8 -10H0V10H-8Z" fill="${pinch>.65?'#ffad6a':'#f7dd94'}"/><path d="M-21 -8H-14M-21 -3H-14" stroke-width="1.45"/></g>`;
 insert('jaws',jaw(-1)+jaw(1)+(working&&cut<1?`<path d="M${116+cut*47} 142l-15 -6v12Z" fill="#ddd8e8"/>`:''));
 let output='';
 const finishedPack=(x)=>`<g transform="translate(${x} 148)"><rect x="-23" y="6" width="46" height="70" fill="#d9efff" rx="2"/><path d="M-23 60Q-11 54 0 60T23 60V76H-23Z" fill="#82c4f4"/>${cow(0,40,.74)}${caption(0,24,'Milk',16,ink)}</g>`;
 if(after||cycleNumber>0){const x=270+(working?windowed(t,.28,.73)*107:0);if(x<351)output=finishedPack(x)}
 if(working){
   let spread=windowed(t,.21,.46),dx=windowed(t,.38,.89)*107, dy=windowed(t,.23,.46)*6;
   const top=1.5+spread*21,side=27-spread*4;
   output+=`<g transform="translate(${163+dx} ${142+dy})"><path d="M-${top} 2 Q-${top} 9 -${side} ${24-spread*15}V75 H${side}V${24-spread*15}Q${top} 9 ${top} 2Z" fill="#fffdf2"/><path d="M-${top} 2H${top}M-${side} 75H${side}" stroke-width="4"/><g opacity="${spread}"><rect x="-23" y="6" width="46" height="70" fill="#d9efff" rx="2"/><path d="M-23 60Q-11 54 0 60T23 60V76H-23Z" fill="#82c4f4"/>${cow(0,40,.74)}${caption(0,24,'Milk',16,ink)}</g></g>`
 }
 insert('out',output);
 const point=(x,y,xx,yy)=>`<path d="M${x} ${y}Q${(x+xx)/2} ${y} ${xx} ${yy}" stroke="${purple}" stroke-width="1.6"/><circle cx="${xx}" cy="${yy}" r="2.5" fill="${purple}" stroke="none"/>`;
 let notes='';
 if(phase===0&&t===0)notes=caption(53,94,'Printed roll',19)+point(82,81,70,61);
 else if(spent)notes=caption(262,122,'Last carton',18)+point(274,128,276,150);
 else if(after)notes=caption(54,181,'Next carton',19)+point(97,184,141,183)+caption(266,116,'First carton',18)+point(280,123,276,150);
 else if(phase===1)notes=caption(55,101,'Milk inside',19)+point(96,103,150,109)+caption(273,193,'Sealed end',19)+point(267,201,188,219);
 else if(phase===2&&t>.82)notes=caption(265,92,'Next carton’s base',17)+point(246,101,169,134)+caption(71,190,'First carton’s top',17)+point(72,175,157,150);
 insert('callouts',notes);
}
let cycleNumber=0,runId=0;
const gentle=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function animateFor(ms,draw,done){
 const id=++runId,then=performance.now();
 function paint(now){
  if(id!==runId)return;
  const t=gentle()?1:clip((now-then)/ms);draw(t);
  if(t<1)requestAnimationFrame(paint);else done?.()
 }
 paint(then)
}
