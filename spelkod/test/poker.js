const G=require('../src/poker.js'),K=s=>s.split(' ').map(x=>'shkr'.indexOf(x[0])*13+'23456789TJQKA'.indexOf(x[1]));
// s=spader h=hjärter k=klöver r=ruter
const O=['s2 h4 k6 r8 sT hJ k3','s2 h2 k6 r8 sT hJ k3','s2 h2 k6 r6 sT hJ k3','s2 h2 k2 r6 sT hJ k3','sA h2 k3 r4 s5 hJ k9','s5 h6 k7 r8 s9 hJ k2','sA s2 s9 s5 sJ hJ k9','s2 h2 k2 r6 s6 hJ k3','s2 h2 k2 r2 sT hJ k3','sA s2 s3 s4 s5 hJ k9','sT sJ sQ sK sA h2 k3'];
let f=-1;for(const o of O){const v=G.worth(K(o));if(v<=f)throw Error('ordning '+o);f=v;console.log(G.name(K(o)))}
const lika=(a,b)=>{if(G.worth(K(a))!==G.worth(K(b)))throw Error(a+' / '+b)},över=(a,b)=>{if(!(G.worth(K(a))>G.worth(K(b))))throw Error(a+' > '+b)};
över('s9 h9 kA r3 s2','k9 r9 hK s8 h7');lika('s9 h9 kA r3 s2 h4','k9 r9 hA s3 k2 r4');över('sK hK k3 r3 s4','sQ hQ kJ rJ sA');över('s6 h6 k6 rA sA h2 k2','s6 h6 k6 r2 s2 hQ kK');lika('s8 h8 k8 r8 sA hA k2','s8 h8 k8 r8 kA h3 k3');över('s2 h2 k2 s3 h3 k3 rA','s2 h2 k2 s3 h3 kA rK');
if(G.best5(K('sT sJ sQ sK sA h2 k3')).length!==5)throw Error('best5');
// sidopotter: a 100, b 300, c 500 (200 tillbaka), a bäst, b näst bäst
function rigg(chips,hands,board){const S=G.create();chips.forEach((_,i)=>G.addPlayer(S,{name:'abcde'[i]}));G.start(S);S.players.forEach((p,i)=>Object.assign(p,{chips:0,put:chips[i],bet:0,fold:hands[i]===null,hand:hands[i]?K(hands[i]):[],had:chips[i],place:0}));S.board=K(board);S.street=3;S.phase='wait';S.turn=null;G.tick(S);return S}
let S=rigg([100,300,500],['sA hA','sK hK','sQ hQ'],'k2 r5 k8 r9 sJ');console.log('sidopotter',S.players.map(p=>p.chips).join(),S.players.map(p=>p.place).join());if(S.players.map(p=>p.chips).join()!=='300,400,200')throw Error('sidopott');
S=rigg([300,300,100],['sA k3','hA r3',null],'k2 r5 k8 r9 sJ');if(S.players.map(p=>p.chips).sort().join()!=='0,350,350')throw Error('delad pott '+S.players.map(p=>p.chips));
S=rigg([101,101,101],['sA k3','hA r3',null],'k2 r5 k8 r9 sJ');if(S.players.reduce((a,p)=>a+p.chips,0)!==303)throw Error('udda mark');
S=rigg([50,200,200],['sA hA',null,'sQ hQ'],'k2 r5 k8 r9 sJ');if(S.players.map(p=>p.chips).join()!=='150,0,300')throw Error('lagd i sidopott '+S.players.map(p=>p.chips));
// ofullständig höjning öppnar inte för ny höjning
S=G.create();for(const n of'abc')G.addPlayer(S,{name:n});G.start(S);{const q=s=>S.players.find(p=>p.seat===s),A=S.turn;G.act(S,A,{do:'raise',to:100});const B=S.turn;q(B).chips=140-q(B).bet;if(!G.act(S,B,{do:'raise',to:140}))throw Error('allin');const C=S.turn;if(G.act(S,C,{do:'raise',to:180}))throw Error('för liten höjning');if(!G.view(S,C).me.raise)throw Error('c ska få höja');G.act(S,C,{do:'call'});if(S.turn!==A||G.view(S,A).me.raise||G.act(S,A,{do:'raise',to:400}))throw Error('a ska bara få syna');if(G.act(S,A,{do:'raise',to:90})||!G.act(S,A,{do:'call'}))throw Error('syna')}
console.log('höjningsreglerna stämmer');
for(const spel of['holdem','byt'])for(const k of[2,3,5]){let H=0,mx=0,show=0,tal={},t0=0,st={};const N=spel==='holdem'?12:8;for(let g=0;g<N;g++){const S=G.create();S.spel=spel;for(let i=0;i<k;i++)G.addPlayer(S,{name:'P'+i,bot:true});G.start(S);let n=0;
while(S.phase!=='over'){const w=G.pending(S);if(w.length){const t=performance.now(),a=G.think(S,w[0]);t0=Math.max(t0,performance.now()-t);if(!G.act(S,w[0],a))throw Error('otillåtet '+JSON.stringify([a,S.phase,S.cur,S.min]));st[S.ev.do]=(st[S.ev.do]||0)+1}else if(!G.tick(S))throw Error('fast i '+S.phase);
 const sum=S.players.reduce((a,p)=>a+p.chips+p.put,0);if(sum!==k*1000)throw Error('marker försvann '+sum);if(S.players.some(p=>p.chips<0))throw Error('minus');
 const alla=[...S.deck,...S.board,...S.players.flatMap(p=>p.hand)];if(new Set(alla).size!==alla.length)throw Error('dubbla kort');
 if(!S.open&&G.view(S,S.players[0].seat).players.some(p=>p.hand))throw Error('läcka');if(S.ev.do==='show'&&!S.result.one)show++;if(++n>20000)throw Error('evig')}
if(S.players.map(p=>p.place).sort().join()!==[...Array(k).keys()].map(i=>i+1).join())throw Error('placering '+S.players.map(p=>p.place));H+=S.no;mx=Math.max(mx,S.no)}
console.log(spel,k,'spelare: givar',(H/N).toFixed(0),'längst',mx,'visningar per giv',(show/H).toFixed(2),'tanke',t0.toFixed(0)+' ms',JSON.stringify(st))}
