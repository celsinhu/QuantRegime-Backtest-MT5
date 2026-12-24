// SPDX-License-Identifier: MIT
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const QR = require('../viewer/audit.js');
const load = rel=>fs.readFileSync(__dirname+'/../'+rel,'utf8');
const sample=load('examples/demo.csv');
const csv=(lines,net='8')=>['QRBT1;USD;100;'+net+';13;PERIOD_H1',QR.header,...lines,'END;'+lines.length].join('\r\n');
const a='2025.01.31 23:00:00;17;TEST;BUY;IN;1;100;0;-1;0;0;EA';
const b='2025.02.01 00:10:00;17;TEST;SELL;OUT;1;111;11;-1;-0.5;-0.5;TP';
const data=QR.parse(csv([a,b]));
test('fixture with 120 round trips reconciles to header',()=>{
  const d=QR.parse(sample);
  assert.equal(d.trades.length,120); assert.equal(Math.abs(d.diff),0);
  assert.equal(QR.stats(d.trades,d.start).net,1344.40);
});
test('both legs include commission, swap and fee',()=>{
  const t=data.trades[0];
  assert.deepEqual([t.net,t.costs,t.commission,t.swap,t.fee,t.reason],[8,-3,-2,-.5,-.5,'TP']);
});
test('scale in, partial closure and weighted prices',()=>{
  const t=QR.parse(csv([a,a.replace(';100;',';120;'),b,b.replace(';111;',';119;')],'16')).trades;
  assert.equal(t.length,1);assert.deepEqual([t[0].open,t[0].close,t[0].volume,t[0].net],[110,115,2,16]);
});
test('multiple positions in one symbol close in time order',()=>{
  const rows=QR.parse(csv([a,a.replace(';17;',';18;').replace('BUY','SELL'),b.replace(';17;',';18;').replace('SELL','BUY'),b],'16')).trades;
  assert.deepEqual(rows.map(t=>t.side),['SELL','BUY']);
});
test('position IDs are strings even above Number safe range',()=>{
  assert.equal(QR.parse(csv([a,b].map(x=>x.replace(';17;',';9223372036854775807;')))).trades.length,1);
});
test('DD starts at original deposit, zeros break losing streak',()=>{
  const r=QR.stats([-10,-20,0,50,-25].map(net=>({net,costs:0})),100);
  assert.deepEqual(r.curve,[100,90,70,70,120,95]);
  assert.deepEqual([r.dd,r.ddPct,r.streak,r.win,r.mean,r.flat],[30,30,2,20,-1,1]);
  assert.equal(r.pf,50/55);
});
test('percentage and absolute drawdown have independent peaks',()=>{
  const s=QR.stats([-25,125,-40].map(net=>({net,costs:0})),100);
  assert.equal(s.dd,40);assert.equal(s.ddPct,25);
});
test('empty, winner-only and loss-only samples',()=>{
  const s=QR.stats([],100);
  assert.deepEqual([s.win,s.pf,s.mean,s.dd],[null,null,null,0]);
  assert.equal(QR.stats(data.trades,100).pf,Infinity);
  assert.equal(QR.stats([{net:-2,costs:0}],100).pf,0);
  assert.equal(QR.parse(csv([],0)).trades.length,0);
});
test('server time used for weekday and hour, exit time for month',()=>{
  assert.equal(QR.groups(data.trades,'day')[0].key,'5');
  assert.equal(QR.groups(data.trades,'hour')[0].key,'23h');
  assert.equal(QR.groups(data.trades,'month')[0].key,'2025-02');
  assert.equal(QR.filter(data.trades,'BUY','2025-02','TEST').length,1);
  assert.equal(QR.filter(data.trades,'SELL','','').length,0);
});
test('reports separate cash adjustments instead of hiding mismatch',()=>{
  assert.equal(QR.parse(csv([a,b],'9.10')).diff,-1.1);
});
test('rejects incomplete and malformed data',()=>{
  for(const lines of [[a],[b],[a,b.replace('OUT;1','OUT;2')],[a,b.replace('SELL','BUY')],
    [a,b.replace('OUT','INOUT')],[a.replace('01.31','02.30'),b],[a.replace('100','NaN'),b],
    [a,b.replace('2025','2024')],[a.replace('TEST','=2+1'),b],[a,b.replace('TP','<script>')]])
    assert.throws(()=>QR.parse(csv(lines)));
  assert.throws(()=>QR.parse(csv([a,b]).slice(0,-1)));
  assert.throws(()=>QR.parse(csv([a,b]).replace('END;2','END;7')));
  assert.throws(()=>QR.parse('unknown'));
});
test('UTF-16 LE and comma decimal',()=>{
  const buf=Buffer.from('\ufeff'+csv([a,b.replace('-0.5','-0,5')]),'utf16le');
  assert.equal(QR.parse(QR.decode(buf)).trades[0].net,8);
});
const html=(head,extra='')=>{
  const row=arr=>'<tr>'+arr.map(v=>'<td><b>'+v+'</b></td>').join('')+'</tr>';
  return '<html><body><img src="ignored"><table>'+row(head.split('|'))+
    row(['2025.01.01 00:00:00',1,'','balance','','','','','','','1 000,00','1 000,00',''])+
    row(['2025.01.10 09:10:00',2,'TEST','sell','in','0.5',130,101,'-1',0,0,999,'private'])+
    extra+row(['2025.01.10 10:10:00',3,'TEST','buy','out','0.5',110,102,'-1',-1,10,1007,'tp 110.0'])+
    '</table></body></html>';
};
const en='Time|Deal|Symbol|Type|Direction|Volume|Price|Order|Commission|Swap|Profit|Balance|Comment';
test('standard EN, PT and JP deal headers and different order numbers',()=>{
  for(const h of [en,'Horário|Negócio|Ativo|Tipo|Direção|Volume|Preço|Ordem|Comissão|Swap|Lucro|Saldo|Comentário',
      '時間|約定|銘柄|タイプ|新規・決済|数量|価格|注文|手数料|スワップ|損益|残高|コメント']){
    const r=QR.parse(html(h));assert.equal(r.start,1000);assert.equal(r.net,7);
    assert.equal(r.trades[0].side,'SELL'); assert.equal(r.trades[0].reason,'TP');
    assert.equal(r.trades[0].net,7);assert.equal(r.trades.length,1);
    assert(!QR.exportTrades(r.trades).includes('private'));
  }
});
test('HTML import fails on ambiguous overlapping trades',()=>{
  const h=html(en);
  const entry=h.match(/<tr><td><b>2025.01.10 09[^]*?<\/tr>/)[0];
  assert.throws(()=>QR.parse(html(en,entry)),/simultâneas/);
  assert.throws(()=>QR.parse(h.slice(0,-10)));
});
test('trades CSV intentionally omits position IDs and metadata',()=>{
  const s=QR.exportTrades(data.trades);
  assert.ok(s.startsWith('start;end;symbol;side;volume;'));
  assert.ok(!s.includes(';17;'));assert.ok(!s.includes('PERIOD_H1'));
});
test('shipped single-file viewer matches source and fixture',()=>{
  const h=load('QuantRegime.html');
  for(const x of ['viewer/view.js','viewer/audit.js','examples/demo.csv']) assert(h.includes(load(x)));
  assert(!/<script[^>]+src=|fetch\(|XMLHttpRequest|localStorage|new WebSocket/.test(h));
});
test('malformed deal dates cannot silently remove complete HTML trades',()=>{
  assert.throws(()=>QR.parse(html(en).replaceAll('2025.01.10','10/01/2025')),/Data inválida/);
});
test('rejects an oversized buffer before decoding',()=>{
  assert.throws(()=>QR.decode(new ArrayBuffer(QR.maxBytes+1)),/32 MiB/);
});
