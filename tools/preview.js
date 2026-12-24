// SPDX-License-Identifier: MIT
// Recalculate the README chart only from the checked-in, generated fixture.
'use strict';
const fs=require('node:fs');
const QR=require('../viewer/audit');
const a=QR.parse(fs.readFileSync(__dirname+'/../examples/demo.csv','utf8'));
const b=QR.costScenario(a,6);
const A=QR.stats(a.trades,a.start), B=QR.stats(b.trades,b.start);
const groups=QR.compareGroups(a.trades,b.trades,'month',true);
const money=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 388" role="img" aria-labelledby="title desc">',
  '<title id="title">QuantRegime · Cost sensitivity</title>',
  '<desc id="desc">Synthetic balance after closed positions and a monthly comparison for the same fills with an additional fee.</desc>',
  '<rect width="1040" height="388" rx="16" fill="#102631"/>',
  '<g font-family="Arial, Helvetica, sans-serif" font-variant-numeric="tabular-nums">'];
function text(x,y,value,size=15,weight=400,color='#ecf5f6',anchor='start'){
  out.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}">${value}</text>`);
}
function line(x,y,end){out.push(`<path d="M${x} ${y}H${end}" stroke="#34505a"/>`);}
const teal='#69efd0',blue='#9bbaff',muted='#b4cbd2',red='#ffac99';
text(32,40,'QuantRegime',24,700);
text(213,39,'MT5    /    COST SENSITIVITY',14,700,muted);
text(1008,39,'SYNTHETIC DATA     ·     USD',14,700,teal,'end');
line(32,60,1008);
text(32,92,'Net  A',15,600,teal);text(32,127,money(A.net),27,700);
text(213,92,'Simulated net  B',15,600,blue);text(213,127,money(B.net),27,700);
text(438,92,'Difference',15,600,muted);text(438,127,money(B.net-A.net),27,700,red);
const min=Math.floor(Math.min(...A.curve,...B.curve)/500)*500;
const max=Math.ceil(Math.max(...A.curve,...B.curve)/500)*500;
const y=n=>Math.round((308-(n-min)/(max-min)*146)*10)/10;
for(let v=min;v<=max;v+=500){
  line(94,y(v),610);text(84,y(v)+5,v.toLocaleString('en-US'),14,400,muted,'end');
}
for(const [s,c] of [[B,blue],[A,teal]]){
  const points=s.curve.map((n,i)=>(94+516*i/s.n).toFixed(1)+','+y(n)).join(' ');
  out.push(`<polyline points="${points}" stroke="${c}" stroke-width="2.3" stroke-linejoin="round" fill="none"/>`);
}
text(32,353,'Balance after '+A.n+' closed positions',15,400,muted);
text(660,92,'Month',15,600,muted);
text(854,92,'Net  A',15,600,teal,'end');
text(1008,92,'Net  B',15,600,blue,'end');
groups.forEach((item,i)=>{
  const h=127+i*35;
  line(660,h-22,1008);text(660,h,item.key,15,400,muted);
  text(854,h,money(item.A.net),16,600,'#ecf5f6','end');
  text(1008,h,money(item.B.net),16,600,'#ecf5f6','end');
});
text(660,353,'B adds USD '+money(b.perLot)+' per closed lot.',15,400,muted);
out.push('</g>','</svg>','');
fs.writeFileSync(__dirname+'/../docs/comparison.svg',out.join('\n'));
