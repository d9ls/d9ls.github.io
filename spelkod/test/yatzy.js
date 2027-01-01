const G=require('../src/yatzy.js');
const t=(k,d,w)=>{if(G.score(k,d)!==w)throw Error(`${G.KAT[k]} ${d} gav ${G.score(k,d)} inte ${w}`)};
t(1,[2,2,2,3,3],6);t(6,[6,6,1,2,3],12);t(6,[5,5,4,4,2],10);t(7,[3,3,4,4,1],14);t(7,[6,6,6,6,1],0);t(7,[2,2,2,5,5],14);t(8,[3,3,3,1,2],9);t(9,[4,4,4,4,1],16);t(9,[4,4,4,4,4],16);t(10,[5,1,3,2,4],15);t(10,[1,2,3,4,6],0);t(11,[6,2,3,5,4],20);t(12,[3,3,4,4,4],18);t(12,[5,5,5,5,5],0);t(12,[3,3,3,5,5],19);t(13,[1,3,4,6,6],20);t(14,[2,2,2,2,2],50);t(14,[2,2,2,2,1],0);console.log('poängfallen stämmer');
for(const sim of[false,true]){let T=0,n=0,b=0,y=0,mx=0;for(let g=0;g<25;g++){const S=G.create();S.sim=sim;for(let i=0;i<3;i++)G.addPlayer(S,{name:'P'+i,bot:true});G.start(S);let st=0;
while(S.phase==='play'){const w=G.pending(S),s=w[Math.random()*w.length|0],t0=performance.now(),a=G.think(S,s);mx=Math.max(mx,performance.now()-t0);if(!G.act(S,s,a))throw Error(JSON.stringify(a));if(++st>3000)throw Error('evig')}
for(const p of G.view(S).players){if(p.sheet.some(x=>x===null))throw Error('lucka');T+=p.total;n++;b+=p.bonus>0;y+=p.sheet[14]>0}}
console.log(sim?'samtidigt':'i tur','snitt',(T/n).toFixed(0),'bonus',(b/n*100).toFixed(0)+'%','yatzy',(y/n*100).toFixed(0)+'%','längsta tanke',mx.toFixed(0),'ms')}
const S=G.create();S.sim=false;G.addPlayer(S,{name:'a'});G.addPlayer(S,{name:'b'});G.start(S);const a=S.turn,o=S.players.find(p=>p.seat!==a).seat,A=x=>G.act(S,a,x);
console.log('avvisas:',!A({do:'score',k:0}),!G.act(S,o,{do:'roll',n:0}),A({do:'roll',n:0}),!A({do:'roll',n:0}),A({do:'roll',n:1}),A({do:'roll',n:2}),!A({do:'roll',n:3}),A({do:'score',k:13}),!A({do:'score',k:1}));
