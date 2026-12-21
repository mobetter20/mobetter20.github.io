const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const load = file => fs.readFileSync(path.join(__dirname, file), "utf8");
const compiled = load("../browse/rotation.js");
const data = JSON.parse(compiled.trim().split("\n").at(-1).slice(3, -2));
const script = load("browse_visits.js");
const db = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return {getItem:k => values.get(k), setItem:(k,v) => values.set(k,v)};
};

function open(plan, storage, session, id, now=10000, visible=true) {
  const anchor = () => ({setAttribute(key,val){this[key]=val;}});
  const prev=anchor(), next=anchor(), random=anchor();
  const home = id === "/";
  const piece = home ? plan.first[0] : id;
  random.dataset = {random:plan.first.filter(x=>x!==piece).join(",")};
  const location = {replace(url){this.replaced=url;}, search:"?notrack=1", hash:"#main"};
  const window = {addEventListener(){}};
  window.self=window.top=window;
  const document = {
    body:{dataset:{pieceId:piece}},
    visibilityState:visible?"visible":"hidden",
    addEventListener(){},currentScript:{hasAttribute:()=>home},
    querySelector(selector){return selector.includes("prev")?prev:selector.includes("next")?next:random;}
  };
  const context = {window,document,location,localStorage:storage,sessionStorage:session,Date:{now:()=>now}};
  vm.runInNewContext(script.replace("/* PLAN */",JSON.stringify(plan)),context);
  return {redirect:location.replaced,prev,next,order:window.ajinVisitOrder?.slice().join(",").split(",")};
}

function check(plan, order) {
  assert.equal(order.length,plan.first.length);
  assert.deepEqual(new Set(order),new Set(plan.first));
  const at=order.indexOf(plan.intro[0]);
  assert.deepEqual(order.slice(at,at+3),plan.intro);
  assert.equal(order.indexOf(plan.pair[1])-order.indexOf(plan.pair[0]),4);
}

test("direct arrivals, tab continuity, idle expiry, and history confined to this browser",()=>{
  const local=db(), session=db();
  const first=open(data,local,session,"/");
  assert.deepEqual(first.order,data.first);
  const direct=open(data,local,session,data.first[4]);
  assert.equal(direct.next.href,"/browse/"+data.first[5]+".html");
  assert.deepEqual(open(data,local,session,"/",20100).order,data.first);
  const later=open(data,local,session,"/",1830000);
  assert.match(later.redirect,/^\/browse\/.*\.html\?notrack=1#main$/);
  const current=afterRedirect(later);
  assert.ok(data.openers.includes(current));
  assert.notEqual(current,data.first[0]);
  const actual=open(data,local,session,current,1830100);
  check(data,actual.order);
  assert.equal(actual.order[0],current);
  assert.equal(actual.prev.href,"/browse/"+actual.order.at(-1)+".html");
  assert.equal(actual.next["aria-label"],"Next, "+data.titles[data.first.indexOf(actual.order[1])]);
  const archive=open(data,local,session,"archived",1830200);
  assert.equal(archive.redirect,undefined);
  assert.equal(archive.next.href,"/browse/"+current+".html");
  assert.deepEqual(archive.order,actual.order);
  const fallback=open(data,{getItem(){throw Error()},setItem(){throw Error()}},db(),"/");
  assert.equal(fallback.redirect,undefined);
  assert.equal(fallback.order,undefined);
  assert.equal(open(data,db(),db(),"/",20000,false).order,undefined);
});
function afterRedirect(result) {return result.redirect.split("/").at(-1).split(".html")[0];}

test("ten mixed releases, several returns, and a deployment during a visit",()=>{
  const local=db(), before=db();
  for(const s of data.first.slice(0,16))open(data,local,before,s);
  const fresh=["10","9","8","7","6","4","3","2","1"].map(n=>"new-"+n);
  const plan={...data,first:[...data.first,...fresh],titles:[...data.titles,...fresh],
    deep:[...data.deep,"new-3","new-6"],openers:[...data.openers,"new-4","new-9"],
    releases:[...fresh,...data.releases]};
  const same=open(plan,local,before,data.first[7]);
  assert.equal(same.order[0],data.first[0]);
  const next=db();
  assert.equal(afterRedirect(open(plan,local,next,"/")),"new-9");
  const returned=open(plan,local,next,"new-9").order;
  check(plan,returned);
  assert.deepEqual([0,2,4,6,14].map(i=>returned[i]),["new-9","new-10","new-8","new-6","new-3"]);
  assert.ok(!returned.includes("new-5"));
  for(const s of returned.slice(0,4))open(plan,local,next,s);
  assert.equal(afterRedirect(open(plan,local,db(),"/")),"new-4");
  const follow=open(plan,local,db(),"new-4");
  assert.equal(follow.redirect,undefined);
  assert.ok(follow.order.indexOf("new-9")>follow.order.indexOf("new-1"));
  check(plan,follow.order);
});

test("partial groups, missing storage, and a fully seen catalogue stay navigable",()=>{
  for(let n=0;n<=data.first.length;n++) {
    const seen=data.first.slice(0,n);
    const storage=db({"ajin-reading-v1":JSON.stringify({initial:data.first,seen})});
    const result=open(data,storage,db(),data.first[0]);
    check(data,result.order);
    assert.notEqual(result.order[0],"about");
  }
  const local=db({"ajin-reading-v1":"{bad"});
  assert.deepEqual(open(data,local,db(),"/").order,data.first);
});
