// Gör en läsbar sida per maskin av handböckerna i index.html, så att varje maskin får en egen adress.
// Ändra aldrig i maskiner/<maskin>/index.html för hand. Körs av seo/bygg.py.
const fs = require('fs'), path = require('path'), R = __dirname;
const js = fs.readFileSync(path.join(R, 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>\s*<\/body>/)[1].split("const $ = (s) =>")[0];
const { BOOKS, TITEL, LANK, SIDA } = new Function(js + ';return { BOOKS, TITEL, LANK, SIDA }')();
const e = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slug = (s) => s.toLowerCase().replace(/å|ä/g, 'a').replace(/ö/g, 'o').replace(/ /g, '-');
const M = BOOKS.filter((b) => b.prog);

const ritning = (fig, del) => {
  const nr = [...fig.matchAll(/class="pin" data-p="([^"]+)"/g)].map((m) => m[1]);
  return `<figure>${fig.replace(/ tabindex="0" role="button"/g, '')}${nr.length ? `<figcaption><ol>${nr.map((k) => `<li>${e(del[k])}</li>`).join('')}</ol></figcaption>` : ''}</figure>`;
};
const sida = (b) => {
  const K = Object.entries(b.kapitel), text = (k) => (b.lank || {})[k] || LANK[k] || TITEL[k] || k;
  const steg = ([h, p, del, varning, x]) => `<li><h3>${e(h)}</h3><p>${e(p)}${typeof x === 'string' ? ` <a href="#${slug(x)}">${e(text(x))}</a>` : x && x.h ? ` <a href="../#${x.h}">${e(x.t)}</a>` : ''}</p>${Array.isArray(x) ? `<table>${x.map((r, i) => `<tr>${r.map((c, j) => (i && j ? `<td>${e(c)}</td>` : `<th>${e(c)}</th>`)).join('')}</tr>`).join('')}</table>` : ''}${varning ? `<p class="warn">${e(varning)}</p>` : ''}</li>`;
  return `<!DOCTYPE html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#15100c">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&display=swap">
<style>
:root{color-scheme:dark;--ink:#21160d;--red:#6b2115;--pale:#ecd9b4}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:16px}
body{margin:0;padding:0 clamp(10px,4vw,40px) 60px;background:#15100c radial-gradient(circle at 50% 320px,#443020,#1d140d 760px,#15100c 1100px) no-repeat;color:#cbb08a;font:21px/1.42 "IM Fell English",Georgia,serif}
a{color:inherit;text-decoration-thickness:1px;text-underline-offset:4px}
nav,main,footer{max-width:820px;margin:0 auto}.top{display:flex;flex-wrap:wrap;gap:0 26px}.top a,.top button{min-height:48px;display:flex;align-items:center;font:inherit;font-size:19px;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
:focus-visible{outline:2px solid var(--pale);outline-offset:3px}
main{padding:clamp(20px,5vw,56px);background:#c9b088 linear-gradient(100deg,rgba(255,236,190,.42),rgba(90,58,24,.16));color:var(--ink);box-shadow:0 20px 60px rgba(0,0,0,.55);clip-path:polygon(0 3px,24% 0,61% 4px,100% 0,calc(100% - 4px) 48%,100% calc(100% - 3px),69% 100%,31% calc(100% - 4px),3px 100%,0 57%)}
h1,h2,h3,p{margin:0;font-weight:400}h1{font-size:clamp(36px,7vw,60px);line-height:1.02}.sub{font-style:italic;font-size:1.05em}
.boken{display:inline-block;margin:18px 0 0;padding:10px 20px 11px;background:var(--red);color:#f4e2bd;text-decoration:none}
.innehall{display:flex;flex-wrap:wrap;gap:2px 22px;margin:20px 0 0;padding:12px 0;border:solid #7d5f35;border-width:1px 0}.innehall a{display:inline-block;padding:5px 0}
section{margin-top:54px}h2{font-size:clamp(29px,5vw,40px);line-height:1.08}
figure{margin:22px 0 0;display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:10px 30px;align-items:center}figure svg{width:100%;height:auto}figcaption{font-size:.9em;font-style:italic}figcaption ol{margin:0;padding-left:1.5em}
.steg{list-style:none;counter-reset:s;margin:12px 0 0;padding:0}.steg>li{counter-increment:s;position:relative;padding:16px 0 16px 2.1em;border-bottom:1px dotted #7d5f35;break-inside:avoid}.steg>li:last-child{border:0}.steg>li::before{content:counter(s);position:absolute;left:0;top:10px;font-size:1.6em;line-height:1.2;color:var(--red)}
h3{font-size:1.2em;line-height:1.2}.warn{margin-top:.5em;padding:.3em .8em .4em;border-left:4px solid var(--red);background:rgba(107,33,21,.1)}
table{width:100%;margin-top:.6em;border-collapse:collapse;font-size:.88em;line-height:1.25}th,td{text-align:left;font-weight:400;vertical-align:top;padding:.3em .6em .3em 0;border-bottom:1px dotted #7d5f35}tr:first-child th{font-style:italic}
.lb{font:15px "IM Fell English",Georgia,serif;fill:#21160d;text-anchor:middle}.l{fill:none;stroke:#2b1b0e;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}.t{stroke-width:1.1;opacity:.7}.w{fill:#dccaa2}.s{fill:#8f774e}.d{fill:#4c3820}.pin circle{fill:#d9ab62;stroke:#5d3d14;stroke-width:1.6}.pin text{font:700 15px Georgia,serif;fill:#21160d;text-anchor:middle;dominant-baseline:central}
footer{padding-top:30px}footer p{color:var(--pale)}footer ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:0 24px}footer a{display:inline-block;padding:7px 0}
@media(max-width:600px){body{font-size:19px}figure{grid-template-columns:1fr}figure svg{max-width:300px;margin:0 auto}.steg>li{padding-left:1.7em}table{font-size:.8em}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
@media print{body{background:none;color:#000;padding:0;font-size:12pt}main{background:none;box-shadow:none;clip-path:none;padding:0;max-width:none}.top,.innehall,.boken,footer{display:none}section{margin-top:24pt}h2{break-after:avoid}figure svg{max-width:60mm}}
</style>
</head>
<body>
<nav class="top"><a href="../">Tillbaka till Maskinparken</a><button onclick="print()">Skriv ut</button></nav>
<main>
<h1>${e(b.name)}</h1><p class="sub">${e(b.sub)}</p>
<a class="boken" href="../#${b.id}">Slå upp den som bok, ett steg i taget</a>
<nav class="innehall" aria-label="Kapitel">${K.map(([k]) => `<a href="#${slug(k)}">${e(TITEL[k] || k)}</a>`).join('')}</nav>
${ritning(b.fig, b.del)}
${K.map(([k, L]) => `<section id="${slug(k)}"><h2>${e(TITEL[k] || k)}</h2>${b.extra?.[k] ? ritning(b.extra[k].fig, b.extra[k].del) : ''}<ol class="steg">${L.map(steg).join('\n')}</ol></section>`).join('\n')}
${b.prog.length ? `<section id="program"><h2>Programmen till maskinen</h2><ol class="steg">${b.prog.map((id) => BOOKS.find((x) => x.id === id)).map((x) => `<li><h3><a href="../#${x.id}">${e(x.name)}</a></h3><p>${e(x.sub)}. ${e(x.lic)}.</p></li>`).join('\n')}</ol></section>` : ''}
</main>
<footer><p>Fler handböcker</p><ul>${M.filter((x) => x !== b).map((x) => `<li><a href="../${SIDA[x.id]}/">${e(x.name)}</a></li>`).join('')}</ul></footer>
</body>
</html>
`;
};
for (const b of M) { const d = path.join(R, SIDA[b.id]); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), sida(b)); }
console.log(M.length + ' maskinsidor');
