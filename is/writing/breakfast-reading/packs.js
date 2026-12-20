const packs=[
 ['Milk','#e0f4ff','#82c4f4','cow'],
 ['Orange','#fff0b7','#ffaf51','orange'],
 ['Soy','#eff7c0','#aad78c','bean'],
 ['Peach','#ffe6e5','#ffa3ad','peach'],
 ['Oat','#faf0db','#efbb7b','oat'],
 ['Cocoa','#ebc79e','#bd745c','cocoa'],
 ['Apple','#d9f4cf','#8cd3ac','apple'],
 ['Grape','#f5e1ff','#c19ce7','grape'],
 ['Berry','#ffdbdf','#ff808d','berry'],
 ['Coco','#dffff6','#71d2ce','coco']
];
const fruit={
 cow:'<path fill="#fff" d="M-12-9Q-22-16-21-6Q-20-2-13-2M12-9Q22-16 21-6Q20-2 13-2"/><path fill="white" d="M-14 5Q-19-16 0-15Q17-16 14 6Z"/><path fill="#403644" d="M-1-15Q-14-16-14-7Q-3-3-1-15Z"/><ellipse cy="7" rx="15" ry="8" fill="#ffc7c4"/><path d="M-6-5v1M6-5v1M-5 6v2M5 6v2" stroke-width="3.1"/>',
 orange:'<circle r="17" cy="2" fill="#ff931f"/><path d="M-12 1q2-7 6-8" fill="none" stroke="white" stroke-width="3"/><path fill="#78b762" d="M0-13Q-3-24 13-18Q8-11 0-13Z"/>',
 bean:'<path d="M-18 9C-1 11-12-18 18-13Q19 17-18 14Z" fill="#6fbc62"/><g fill="#edf4a6"><circle cx="-8" cy="9" r="5"/><circle cx="2" cy="3" r="5"/><circle cx="11" cy="-6" r="5"/></g>',
 peach:'<path d="M0-11C18-22 28 6 0 18C-27 6-18-21 0-11Z" fill="#ff8c81"/><path d="M0-11Q9-3 3 7" fill="none"/><path d="M0-12Q-1-22-15-19Q-12-10 0-12Z" fill="#89af64"/>',
 oat:'<path d="M-8 21L6-16"/><g fill="#fff6bd"><ellipse rx="4" ry="8" transform="translate(-10 5) rotate(-25)"/><ellipse rx="4" ry="8" transform="translate(-4 -7) rotate(-26)"/><ellipse rx="4" ry="8" transform="translate(7 -14) rotate(22)"/><ellipse rx="4" ry="8" transform="translate(6 10) rotate(63)"/><ellipse rx="4" ry="8" transform="translate(11 -1) rotate(67)"/></g>',
 cocoa:'<g transform="rotate(21)"><rect x="-12" y="-17" width="24" height="34" rx="3" fill="#80503f"/><path d="M0-16V16M-12-6H12M-12 6H12" fill="none"/></g>',
 apple:'<path d="M0-10C-22-23-24 17-5 16Q0 14 5 16C23 18 22-23 0-10Z" fill="#f96753"/><path d="M0-10L-2-19"/><path d="M0-11Q4-23 13-18Q8-11 0-11Z" fill="#8ab15b"/><path d="M-11-3L-10-5" stroke="white" stroke-width="3"/>',
 grape:'<g fill="#ae7edb"><circle cx="-10" cy="-6" r="7"/><circle cx="10" cy="-6" r="7"/><circle cy="12" r="7"/><circle cx="-6" cy="4" r="7"/><circle cx="6" cy="4" r="7"/><circle cy="-7" r="7"/></g><path d="M-2-14Q3-24 14-18Q10-10-2-14Z" fill="#72bd78"/>',
 berry:'<path d="M0 19C-26 2-18-16 0-12C19-15 22 1 0 19Z" fill="#ff5c6b"/><path d="M0-12L-11-17L-6-10L0-7L6-11L10-20Z" fill="#94c76a"/><path d="M-8-2l1 2M2-1l-1 2M6 4l-1 2M-4 6v1" stroke="#fff5aa"/>',
 coco:'<g transform="rotate(-16)"><path d="M-17-2Q-14 22 5 14Q16 10 17-2Z" fill="#a66a49"/><ellipse cy="-3" rx="17" ry="9" fill="white"/><path d="M3-3L10-18H17" fill="none"/></g>'
};
function face(i){
 const [name,bg,color,shape]=packs[i];
 let body;
   const n=name.length, size=n<4?25:n===4?22:18;
   body='<path d="M6 104Q25 91 43 106T76 106V145Q39 148 6 144Z" fill="'+color+'"/>'+
   '<path d="M6 121Q35 111 75 124" fill="none" stroke="white" stroke-width="3.5"/>'+
   '<g transform="translate(41 86)" stroke-width="2.3">'+fruit[shape]+'</g>'+
   '<text x="41" y="56" text-anchor="middle" stroke="none" fill="#251c2d" style="font:700 '+size+'px Lora,serif;letter-spacing:-1.3px" transform="rotate(-4 41 56)">'+name+'</text>'+
   '<g fill="#2d2531" stroke="none"><circle cx="34" cy="135" r="2.2"/><circle cx="41" cy="135" r="2.2"/><circle cx="48" cy="135" r="2.2"/></g>';
 return '<svg viewBox="0 0 82 155" aria-hidden="true" stroke="#281f2b" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round" fill="'+bg+'"><path d="M5 31L14 13H68L77 31Z" fill="'+color+'"/><path d="M14 13L14 7Q41 5 68 7V13Z"/><path d="M5 31H77V145Q41 148 5 145Z" stroke="none"/>'+body+'<path d="M5 31H77V145Q41 148 5 145Z" fill="none"/><path d="M14 13L22 27M68 13L62 26" fill="none" stroke-width="1.6"/></svg>';
}
function underneath(i,ours){
 const accent=packs[i][2];
 const mark=ours?
 '<path fill="#173f89" d="M22 29L36 7L50 29Z"/><circle cx="36" cy="21" r="4" fill="#fff"/><path d="M13 31H59" stroke="#db3e35" stroke-width="3"/><g style="font:700 21px DM,sans-serif;letter-spacing:-1px" text-anchor="middle" fill="#163c85"><text x="36" y="50">Tetra</text><text x="36" y="66" style="font-size:19px">Pak</text></g>':
 '<g fill="#969098"><path d="M26 29l10-9 10 9-10 9Z"/><path d="M19 45h34m-30 5h26" stroke="#8f8991" stroke-width="2.7"/></g>';
 return '<svg class="base" viewBox="0 0 72 72" aria-hidden="true"><rect x="0" y="0" width="72" height="72" rx="2" fill="'+(ours?'#fff':'#f1eeee')+'" stroke="#281f2b" stroke-width="3"/><path d="M0 1L18 20L0 39ZM72 1L54 20L72 39Z" stroke="#726575" stroke-width="1.3" fill="'+accent+'" fill-opacity=".5"/><path d="M2 61L13 70M70 61L59 70M2 5H70" stroke="#aaa0a9" stroke-width="1.2"/>'+mark+'</svg>';
}
function carton(i,ours=true,turned=false,still=false){
 const tag=still?'span':'button';
 const label=turned?(ours?'Tetra Pak. ':'Other supplier. ')+'Stand upright.':'Check underneath.';
 const a=still?' aria-hidden="true"':' data-carton="'+i+'" aria-label="'+packs[i][0]+' carton. '+label+'" aria-pressed="'+turned+'"';
 return '<'+tag+' class="pack '+([1,4,7].includes(i)?'short':i===2||i===5||i===8?'small':'')+(turned?' flipped':'')+'"'+a+'><span class="carton">'+face(i)+underneath(i,ours)+'</span></'+tag+'>';
}
