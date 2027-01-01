const G=require('../src/vandtia.js');
for(const hus of[false,true])for(const k of[2,3,4,5]){let T=0,mx=0,st={},games=400,stuck=0;
for(let g=0;g<games;g++){const S=G.create();S.hus=hus;for(let i=0;i<k;i++)G.addPlayer(S,{name:'P'+i,bot:true});G.start(S);let t=0;
 while(S.phase!=='over'){const w=G.pending(S);if(!w.length)throw Error('fast');const s=w[0],a=G.think(S,s);if(!G.act(S,s,a))throw Error('otillåtet '+JSON.stringify(a));
  const all=[...S.stock,...S.pile,...S.players.flatMap(p=>[...p.hand,...p.up,...p.down].filter(c=>c!==null))];if(new Set(all).size!==all.length||all.length+S.gone!==52)throw Error('kort försvann');
  if(S.stock.length&&S.players.some(p=>p.hand.length<3))throw Error('drog inte');
  const v=G.view(S,S.players[0].seat),o=JSON.stringify(v.players);if(v.players.some(p=>typeof p.hand!=='number'||p.down.some(x=>typeof x!=='boolean')))throw Error('läcka');
  if(S.phase==='play'&&!G.left(S.players.find(p=>p.seat===S.turn)))throw Error('tur till klar');
  st[S.ev.do+(S.ev.clear?' '+S.ev.clear:'')]=(st[S.ev.do+(S.ev.clear?' '+S.ev.clear:'')]||0)+1;if(++t>3000){stuck++;break}}
 T+=t;mx=Math.max(mx,t)}
console.log(hus?'chansning':'original',k,'sp: snitt',(T/games).toFixed(0),'drag, max',mx,'evighet',stuck,JSON.stringify(st))}
// fuskförsök
const S=G.create();G.addPlayer(S,{name:'a'});G.addPlayer(S,{name:'b'});G.start(S);const[a,b]=S.players;G.act(S,a.seat,{do:'ready'});G.act(S,b.seat,{do:'ready'});S.turn=a.seat;S.pile=[11];a.hand=[3,16,8];S.stock=[];
console.log('avvisas:',!G.act(S,a.seat,{do:'play',c:[3]}),!G.act(S,b.seat,{do:'take'}),!G.act(S,a.seat,{do:'play',c:[8,3]}),!G.act(S,a.seat,{do:'blind',i:0}),!G.act(S,a.seat,{do:'chance'}),'| tia vänder och samma igen:',G.act(S,a.seat,{do:'play',c:[8]})&&S.ev.clear==='tia'&&S.turn===a.seat&&!S.pile.length,'| par:',G.act(S,a.seat,{do:'play',c:[3,16]}),S.turn===b.seat);
