const G=require('../src/skitgubbe.js');
for(const [k,avst] of[[2,false],[2,true],[3,false],[4,false]]){let T=0,mx=0,A=0,st={},fast=0,skip=0;const N=500;for(let g=0;g<N;g++){const S=G.create();S.avst=avst;for(let i=0;i<k;i++)G.addPlayer(S,{name:'P'+i,bot:true});G.start(S);let n=0;
while(S.phase!=='over'){const w=G.pending(S);if(w.length){const a=G.think(S,w[0]);if(!G.act(S,w[0],a))throw Error('otillåtet '+JSON.stringify(a))}else{A+=n;if(!G.tick(S))throw Error('fast i '+S.phase);if(S.players.some(p=>p.out))skip++}
 const e=S.ev;st[e.do+(e.tie?' stunsa':'')+(e.from==='stock'?' chans':'')+(e.done?' klart':'')]=(st[e.do+(e.tie?' stunsa':'')+(e.from==='stock'?' chans':'')+(e.done?' klart':'')]||0)+1;
 const all=[...S.stock,...S.side,...S.table.map(x=>x.c),...S.players.flatMap(p=>[...p.hand,...p.won]),...(S.phase==='samla'||S.phase==='vänd'?[S.hidden].filter(x=>x!==null):[])];if(new Set(all).size!==all.length||all.length+S.gone!==52)throw Error('kort försvann '+all.length+' '+S.gone+' '+e.do);
 if(S.phase==='samla'&&S.stock.length&&S.players.some(p=>p.hand.length!==3))throw Error('inte tre kort');if(S.phase==='bli av'&&!S.players.find(p=>p.seat===S.turn).hand.length)throw Error('tur utan kort');
 const v=G.view(S,S.players[0].seat);if(JSON.stringify(v.players).includes('[')&&v.players.some(p=>typeof p.hand!=='number'))throw Error('läcka');if(S.phase==='vänd'&&v.trump!==null)throw Error('trumf syns');
 if(++n>4000){fast++;break}}
 if(S.phase==='over'&&S.order.length!==k-1)throw Error('ordning '+S.order);T+=n;mx=Math.max(mx,n)}
console.log(k,'spelare',avst?'avstick':'',': snitt',(T/N).toFixed(0),'drag, fas ett',(A/N).toFixed(0),'längst',mx,'eviga',fast,'utan kort till fas två',skip,JSON.stringify(st))}
// kända fall, tre spelare. 0-12 spader, 13-25 hjärter, 26-38 klöver, 39-51 ruter
const S=G.create();for(const n of'abc')G.addPlayer(S,{name:n});G.start(S);const[a,b,c]=S.players;S.lead=S.turn=a.seat;a.hand=[5,1,2];b.hand=[18,20,3];c.hand=[4,6,7];S.stock=[30,31,32,37,34,35];const ok=(t,x)=>{if(!x)throw Error(t)};
ok('spela',G.act(S,a.seat,{do:'play',c:5}));ok('tur b',S.turn===b.seat);ok('stunsa',G.act(S,b.seat,{do:'play',c:18})&&S.ev.tie&&S.turn===a.seat&&S.table.length===2);ok('chans',G.act(S,a.seat,{do:'flip'})&&a.hand.length===3);ok('c får inte',!G.act(S,c.seat,{do:'play',c:4}));ok('b tar fyra',G.act(S,b.seat,{do:'play',c:20})&&S.ev.win===a.seat||S.ev.win===b.seat);ok('fyra kort',(a.won.length||b.won.length)===4);
Object.assign(S,{phase:'bli av',trump:39,table:[],stock:[],side:[],size:3});a.hand=[5,40];b.hand=[3,8,45];c.hand=[20,21];S.turn=a.seat;
ok('ut',G.act(S,a.seat,{do:'play',c:5}));ok('för låg',!G.act(S,b.seat,{do:'play',c:3}));ok('slå',G.act(S,b.seat,{do:'play',c:8}));ok('fel färg',!G.act(S,c.seat,{do:'play',c:20}));ok('ta upp översta',G.act(S,c.seat,{do:'pick'})&&S.ev.c===8&&S.table.length===1&&S.turn===a.seat);ok('a slår sitt eget med trumf',G.act(S,a.seat,{do:'play',c:40})&&a.out&&S.order[0]===a.seat&&S.turn===b.seat);ok('övertrumf klart',G.act(S,b.seat,{do:'play',c:45})&&S.ev.done&&S.turn===b.seat&&S.size===2);
ok('b ut med sista',G.act(S,b.seat,{do:'play',c:3})&&S.phase==='over'&&S.loser===c.seat);console.log('kända fall stämmer');
