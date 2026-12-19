const LABELS = {
    introvert: [
      {
        statement: "You recharge alone.",
        questions: [
          "After what kind of day, specifically?",
          "Recharging from what — people, noise, performance, decisions?",
          "Compared to recharging with whom?",
          "Always, or only since something changed?"
        ]
      },
      {
        statement: "You prefer deep conversations to small talk.",
        questions: [
          "With anyone, or with specific people?",
          "Prefer them how — initiate them, or just enjoy them when they happen?",
          "What counts as deep, and who decided?",
          "Is it small talk you dislike, or small talk with people you find boring?"
        ]
      },
      {
        statement: "You need time to process before responding.",
        questions: [
          "Process what — facts, feelings, the other person's reaction?",
          "In what kinds of conversations specifically?",
          "Need it, or take it because you've been punished for not taking it?",
          "With strangers, with family, with your partner, at work — same answer?"
        ]
      },
      {
        statement: "You find large groups draining.",
        questions: [
          "Draining how — bored, anxious, overstimulated, performing?",
          "Groups of strangers, or groups of people you know?",
          "Always draining, or draining unless you have a role?",
          "Draining at the time, or draining the next day?"
        ]
      },
      {
        statement: "You have a small circle of close friends.",
        questions: [
          "Small by choice, or small because that's what life produced?",
          "Close how — see them often, trust them, share things with them?",
          "Has the circle always been this size?",
          "Would you want it bigger if it could be?"
        ]
      },
      {
        statement: "You think before you speak.",
        questions: [
          "Think about what — what to say, how it'll land, who's listening?",
          "Always, or only when stakes feel high?",
          "Is the thinking helping, or is it a delay you can't shut off?",
          "Compared to whom — specifically, who in your life doesn't?"
        ]
      }
    ],

    perfectionist: [
      {
        statement: "You hold yourself to high standards.",
        questions: [
          "Whose standards, originally?",
          "High compared to what — your past self, your peers, an imagined version of you?",
          "In what areas, and where do you not bother?",
          "Hold yourself, or get held there by something else?"
        ]
      },
      {
        statement: "You notice mistakes others miss.",
        questions: [
          "Notice them how — with relief, with anxiety, with contempt?",
          "Mistakes in what — work, behavior, appearance, speech?",
          "Notice them in others, in yourself, or both?",
          "Notice them, or look for them?"
        ]
      },
      {
        statement: "You'd rather not start than do something poorly.",
        questions: [
          "Poorly by whose measure?",
          "Not start, or not finish?",
          "Always, or only when someone's watching?",
          "Is it about the work, or about being seen doing the work?"
        ]
      },
      {
        statement: "You find it hard to delegate.",
        questions: [
          "Hard because they'll do it wrong, or hard because you'll feel useless?",
          "Delegate to anyone, or to specific people?",
          "Hard now, or hard since something specific happened?",
          "Is it delegating, or is it trusting?"
        ]
      },
      {
        statement: "You can be your own harshest critic.",
        questions: [
          "Critic of what — output, choices, body, voice, character?",
          "Harsh in what voice — yours, or someone else's you absorbed?",
          "Always, or only after something goes wrong?",
          "Critic, or commentator you can't turn off?"
        ]
      },
      {
        statement: "You take pride in your work.",
        questions: [
          "Pride, or relief?",
          "Pride in the work, or pride in being someone who works that hard?",
          "In all your work, or only the visible kind?",
          "Take pride, or need the pride to justify the cost?"
        ]
      }
    ],

    anxious: [
      {
        statement: "You worry about things others don't.",
        questions: [
          "Worry about what specifically — health, money, people, the future, the past?",
          "Others, or specific others — your family, your partner, your friends?",
          "Worry, or notice things they're choosing not to?",
          "Always, or since something specific?"
        ]
      },
      {
        statement: "You think through worst-case scenarios.",
        questions: [
          "Think through them once, or loop on them?",
          "To prepare, or to feel prepared?",
          "About yourself, or about people you love?",
          "Does the thinking make the scenario less likely, or just more vivid?"
        ]
      },
      {
        statement: "You have trouble relaxing.",
        questions: [
          "Trouble starting, or trouble staying?",
          "Relaxing alone, or relaxing around others?",
          "Trouble now, or trouble since the conditions of your life changed?",
          "Is it relaxing you can't do, or stopping you can't do?"
        ]
      },
      {
        statement: "You're sensitive to other people's moods.",
        questions: [
          "Sensitive how — you absorb them, or you notice them and stay separate?",
          "All people's, or specific people's?",
          "Sensitive, or scanning?",
          "Helpful sensitivity, or sensitivity that costs you something?"
        ]
      },
      {
        statement: "You feel things deeply.",
        questions: [
          "Feel them deeply, or for a long time?",
          "All feelings, or mostly the difficult ones?",
          "Feel them, or get stuck in them?",
          "Compared to whom in your life?"
        ]
      },
      {
        statement: "You overthink things.",
        questions: [
          "Overthink, or think the right amount about the wrong thing?",
          "Decisions, conversations you've already had, or both?",
          "Always, or in specific contexts?",
          "Is it overthinking, or is the situation actually that complicated?"
        ]
      }
    ],

    "people-pleaser": [
      {
        statement: "You put others' needs before your own.",
        questions: [
          "Whose needs, specifically?",
          "Put theirs first, or put yours so far back you can't find them?",
          "All the time, or in specific relationships?",
          "Has it always been this way, or did it start with someone?"
        ]
      },
      {
        statement: "You find it hard to say no.",
        questions: [
          "Hard to say it, or hard to mean it once you've said it?",
          "Hard to say no to whom — strangers, friends, family, a specific person?",
          "Hard because of guilt, or hard because of what comes after?",
          "Is it the no that's hard, or what the no would reveal?"
        ]
      },
      {
        statement: "You're attuned to what others want from you.",
        questions: [
          "Attuned, or scanning?",
          "Want, or expect?",
          "Helpful, or exhausting?",
          "From everyone, or from specific people whose disappointment costs more?"
        ]
      },
      {
        statement: "You avoid conflict when possible.",
        questions: [
          "Avoid it, or smooth it before it forms?",
          "All conflict, or conflict with people who matter?",
          "Avoid because peace is the goal, or because you don't trust how it ends?",
          "Always, or since you learned what conflict can do?"
        ]
      },
      {
        statement: "You're known as easygoing.",
        questions: [
          "Known by whom?",
          "Easygoing, or quiet about what you want?",
          "Is the reputation accurate, or is it the version of you that costs the least?",
          "Easygoing in what areas, and where are you not?"
        ]
      },
      {
        statement: "You apologize even when it's not your fault.",
        questions: [
          "Apologize for what, exactly?",
          "To diffuse the moment, or because you genuinely feel responsible?",
          "To everyone, or to specific people you've learned to manage?",
          "Apologize, or pre-empt blame before it lands?"
        ]
      }
    ],

    lazy: [
      {
        statement: "You put things off.",
        questions: [
          "Put off what — boring tasks, hard tasks, tasks that matter?",
          "Put off, or avoid because finishing is the scary part?",
          "Always, or in specific areas of your life?",
          "Lazy, or under-resourced for the thing you're avoiding?"
        ]
      },
      {
        statement: "You'd rather rest than work.",
        questions: [
          "Rest, or hide?",
          "Rather than work, or rather than this specific work?",
          "Rest from what — physical labor, decisions, performing, being looked at?",
          "Has it always felt this way, or only since the work changed?"
        ]
      },
      {
        statement: "You start things and don't finish them.",
        questions: [
          "Don't finish, or move on once the interesting part is over?",
          "Don't finish what — projects, books, plans, relationships?",
          "Don't finish, or finish privately and never show anyone?",
          "Is it finishing that's hard, or being judged on the finished thing?"
        ]
      },
      {
        statement: "You take shortcuts.",
        questions: [
          "Shortcuts that work, or shortcuts that cost more later?",
          "On what — chores, work, conversations, your own goals?",
          "Lazy shortcuts, or efficient ones you've decided to call lazy?",
          "Always, or only when you don't believe in the long version?"
        ]
      },
      {
        statement: "You do the minimum required.",
        questions: [
          "Minimum required by whom?",
          "The minimum, or the maximum you can do without burning out?",
          "Minimum at work, in friendships, at home — same answer?",
          "Lazy, or correctly calibrated to a thing you don't care about?"
        ]
      },
      {
        statement: "You'd rather be told what to do than figure it out.",
        questions: [
          "Rather, or relieved when it happens?",
          "About what — career, daily tasks, big decisions?",
          "Lazy, or tired of being the one who decides?",
          "Always, or only when the stakes feel high?"
        ]
      }
    ],

    creative: [
      {
        statement: "You see things others don't.",
        questions: [
          "See them, or notice them and not say anything?",
          "See what — patterns, possibilities, problems, openings?",
          "In what areas — work, art, people, your own life?",
          "Always, or only in places you've been told you're allowed to be creative?"
        ]
      },
      {
        statement: "You think outside the box.",
        questions: [
          "Whose box?",
          "Think outside it, or never been comfortable inside it?",
          "About big things, or about small things others don't bother with?",
          "Creative, or just operating from somewhere different and calling it that?"
        ]
      },
      {
        statement: "You need creative outlets.",
        questions: [
          "Need them how — to feel like yourself, to process things, to escape?",
          "Outlets for what specifically?",
          "Need to make, or need to be seen making?",
          "Always, or since something in your life had to be expressed somewhere?"
        ]
      },
      {
        statement: "You get bored with routine.",
        questions: [
          "Bored, or restless?",
          "All routine, or routine that wasn't your idea?",
          "Bored quickly, or bored once the novelty actually runs out?",
          "Creative, or under-stimulated?"
        ]
      },
      {
        statement: "You have a lot of ideas.",
        questions: [
          "Ideas, or starting points you haven't done anything with?",
          "Ideas about what — work, art, projects, ways things could be different?",
          "Have them, or get them — and where do they come from?",
          "A lot, or a few that keep returning in different shapes?"
        ]
      },
      {
        statement: "You're often called creative.",
        questions: [
          "Called it by whom?",
          "Called creative, or called creative as a way of explaining you?",
          "Accurate, or a label that's done some work for you?",
          "Does the label describe what you do, or what people expect from you?"
        ]
      }
    ]
  };

  const LABEL_ORDER = ['introvert', 'perfectionist', 'anxious', 'people-pleaser', 'lazy', 'creative'];


const app=document.getElementById('app');
const get=s=>document.querySelector(s);
const safe=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active=null,state=null;
// Each label has its own record so another tab editing a different label can
// save without overwriting this one. Leave the original label.data intact.
const recordKey = name => 'label.v2.' + name;
const data = {};
function warn(){get('#notice').textContent='Saving is unavailable here. Your answers will stay open for this session.'}
function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch (error) {
    if (!(error instanceof SyntaxError)) warn();
    return null;
  }
}

function validState(candidate, count) {
  if (!candidate || !Array.isArray(candidate.items) || candidate.items.length !== count) return false;
  if (!Number.isInteger(candidate.index) || candidate.index < 0 || candidate.index >= count) return false;
  if (!['choose','reply','final'].includes(candidate.page)) return false;
  if (!candidate.items.every(item => item &&
      (item.picked === null || [0,1,2,3].includes(item.picked)) &&
      Array.isArray(item.notes) && item.notes.length === 4 &&
      item.notes.every(note => typeof note === 'string'))) return false;
  if (candidate.page === 'reply' && candidate.items[candidate.index].picked === null) return false;
  if (candidate.page === 'final' || candidate.review) {
    return candidate.items.every(item => item.picked !== null);
  }
  return candidate.items.slice(0, candidate.index).every(item => item.picked !== null);
}

function loadLabel(name) {
  const count = LABELS[name].length;
  const saved = read(recordKey(name));
  if (validState(saved, count)) return saved;
  const answers = read('label.data')?.[name]?.answers;
  if (!Array.isArray(answers)) return null;
  const result = empty(name);
  result.items.forEach((item, index) => {
    const old = answers[index];
    if (!old || ![0,1,2,3].includes(old.questionIndex)) return;
    item.picked = old.questionIndex;
    item.notes[item.picked] = typeof old.answer === 'string' ? old.answer : '';
    item.done = true;
  });
  if (!result.items.some(item => item.done)) return null;
  const next = result.items.findIndex(item => !item.done);
  if (next < 0) result.page = 'final';
  else result.index = next;
  return result;
}

function save(){
  try { localStorage.setItem(recordKey(active), JSON.stringify(state)); }
  catch { warn(); }
}
function card(type,html){
 app.className=type;
 app.innerHTML=html;
 fit();
 window.scrollTo(0,0);
 const heading=get('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});
}
function fit(){
 if(!app.classList.contains('choose'))return;
 app.classList.remove('tight','short');
 for(const c of ['tight','short'])if(app.offsetTop+app.offsetHeight>innerHeight-4)app.classList.add(c);
}
function empty(name=active){return {index:0,page:'choose',review:false,items:LABELS[name].map(()=>({picked:null,notes:['','','',''],done:false}))}}
function home(){
 active=null;state=null;
 for(const name of LABEL_ORDER) data[name] ??= loadLabel(name);
 card('entry',`<div class="row"><span class="eyebrow">Personality assessment</span><span class="mark">label</span></div>
 <h1>Which one are you?</h1>
 <p>Select the label you give yourself.</p>
 <div class="labels">${LABEL_ORDER.map(l=>{
  let x=data[l],status=x?(x.page==='final'?'Revisit':'Resume · '+(x.index+1)+' / 6'):'';
  return '<button class="label" data-name="'+l+'">'+l+(status?'<small>'+status+'</small>':'')+'</button>';
 }).join('')}</div>`);
}
function nav(back){
 return `<div class="row nav"><button class="plain" data-action="${back}">← ${back==='previous'?'Back':back==='final'?'Review':'Labels'}</button>
 <div class="counter"><span class="dots" aria-hidden="true">${state.items.map((x,n)=>'<i class="'+(n===state.index?'here':x.done?'past':'')+'"></i>').join('')}</span>${state.index+1} / 6</div></div>`
}
function draw(){
 save();
 const i=state.index, record=state.items[i], item=LABELS[active][i];
 if(state.page==='final')return finalPage();
 if(state.page==='choose'){
  card('choose',nav(state.review?'final':i===0?'home':'previous')+`
   <h1>${safe(item.statement)}</h1>
   <p class="prompt">Which question would you ask yourself?</p>
   <div class="choices">${item.questions.map((q,n)=>`<button class="choice" data-choice="${n}" aria-pressed="${record.picked===n}"><span class="ring" aria-hidden="true"></span><span>${safe(q)}</span></button>`).join('')}</div>`);
  return;
 }
 const answer=record.notes[record.picked];
 card('reply',nav(state.review?'final':i===0?'home':'previous')+`
  <p class="statement">${safe(item.statement)}</p>
  <h1 id="question">${safe(item.questions[record.picked])}</h1>
  <textarea aria-labelledby="question" autocomplete="off" placeholder="Your answer (optional)" rows="2"></textarea>
  <p class="hint" id="status">Answer if you want, or sit with it.</p>
  <div class="row actions"><button class="plain" data-action="choose">Change question</button><button class="cta" data-action="next"></button></div>`);
 const field=get('textarea');
 field.value=answer;
 function update(){
  const has=field.value.trim().length>0;
  get('.cta').textContent=state.review?'Back to review →':has?'Continue →':'Sit with it →';
  get('#status').textContent=has?'Saved in this browser.':'Answer if you want, or sit with it.';
  if(get('#notice').textContent)get('#status').textContent='Editing in this session.';
 }
 field.addEventListener('input',()=>{
  record.notes[record.picked]=field.value;
  save();update();
 });
 update();
}
function finalPage(){
 card('final',`<div class="row nav"><button class="plain" data-action="home">← Labels</button><span class="mark">label</span></div>
 <h1><span>You said</span> ${safe(active)}</h1>
 <p class="hint">Tap a question to revisit it.</p>
 <div class="review">${state.items.map((r,i)=>{
  const a=r.notes[r.picked];
  return `<button class="item" data-edit="${i}"><span><span class="context">${safe(LABELS[active][i].statement)}</span>${safe(LABELS[active][i].questions[r.picked])}${a.trim()?'<span class="own">'+safe(a)+'</span>':''}</span></button>`
 }).join('')}</div>
 <footer><p>Questions stay open.</p><button data-action="home">Question another label →</button></footer>`);
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.name){active=d.name;if(!get('#notice').textContent) data[active]=loadLabel(active);
 state=data[active]??=empty();return draw()}
 if(d.action==='home')return home();
 if(d.edit!==undefined){state.index=Number(d.edit);state.page='reply';state.review=true}
 if(d.choice!==undefined){state.items[state.index].picked=Number(d.choice);state.page='reply'}
 if(d.action==='choose')state.page='choose';
 if(d.action==='previous'){
  state.index=Math.max(0,state.index-1);state.page='choose';
 }
 if(d.action==='final'){state.page='final';state.review=false}
 if(d.action==='next'){
  state.items[state.index].done=true;
  if(state.review||state.index===state.items.length-1){state.page='final';state.review=false}
  else{state.index++;state.page='choose'}
 }
 draw()
});
window.addEventListener('resize',fit);
document.fonts.ready.then(fit);
home();
