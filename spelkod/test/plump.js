const G=require('../src/plump.js');
let mx=0;for(const sim of[true,false])for(const k of[2,3,4,5]){let ok=0,tot=0,ned=0,bids=0,cards=0,plays=0,games=9,win={};
for(let g=0;g<games;g++){const S=G.create();S.len=g%3?'helt':'kort';S.sim=sim;for(let i=0;i<k;i++)G.addPlayer(S,{name:'P'+i,bot:true});G.start(S);
 while(S.phase!=='over'){if(S.phase==='pause'){G.next(S);continue}
  const w=G.pending(S);if(!w.length)throw Error('fast');const s=w[Math.floor(Math.random()*w.length)];
  const v=G.view(S,S.players.find(p=>p.seat!==s).seat);const t=JSON.stringify(v.players);if(/hand/.test(t))throw Error('läcka');if(S.sim&&S.phase==='bid'&&v.players.some(p=>p.bid!==null))throw Error('budläcka');
  const bef=S.phase;const t0=performance.now(),A=G.think(S,s);mx=Math.max(mx,performance.now()-t0);if(!G.act(S,s,A))throw Error('otillåtet '+S.phase);if(S.ev.do==='card')plays++;
  if(bef!=='play'&&S.phase==='play'){const n=v.n,b=S.players.reduce((a,p)=>a+p.bid,0);if(b===n)throw Error('jämnt');bids+=b;cards+=n}
  if(S.ev.end&&S.players.reduce((a,p)=>a+p.won,0)!==v.n)throw Error('stick')}
 for(const p of S.players){for(const r of p.rows){tot++;if(r.pts!==null){ok++;if(r.pts!==(r.bid?10+r.bid:5))throw Error('poäng')}}if(p.score!==p.rows.reduce((a,r)=>a+(r.pts||0),0))throw Error('summa')}}
console.log(sim?'samtidigt':'i tur',k,'spelare: träff',(ok/tot*100).toFixed(0)+'%','bud/stick',(bids/cards).toFixed(2),'längsta tanke',mx.toFixed(0)+' ms','kort per parti',(plays/games).toFixed(0))}
// kända fall
const S=G.create();S.sim=false;for(let i=0;i<3;i++)G.addPlayer(S,{name:'P'+i});G.start(S);S.dealer=2;S.turn=S.players[0].seat;
const[a,b,c]=S.players.map(p=>p.seat);console.log(G.act(S,b,{do:'bid',v:1,r:0})===false,G.act(S,a,{do:'bid',v:2,r:0}),G.act(S,b,{do:'bid',v:2,r:0}),G.act(S,c,{do:'bid',v:1,r:0})===false,G.act(S,c,{do:'bid',v:0,r:0}),'utspel till närmast efter given vid lika:',S.turn===a);
S.players[0].hand=[13,14,15,16,17];S.players[1].hand=[12,18,19,20,21];S.players[2].hand=[12,11,10,9,8];S.turn=a;
console.log(G.act(S,a,{do:'card',c:17}),G.act(S,b,{do:'card',c:12})===false,G.act(S,b,{do:'card',c:18}),G.act(S,c,{do:'card',c:12}),'högsta i färgen vinner:',S.ev.win===b);
