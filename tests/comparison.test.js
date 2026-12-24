// SPDX-License-Identifier: MIT
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const QR=require('../viewer/audit');
const demo=QR.parse(fs.readFileSync(__dirname+'/../examples/demo.csv','utf8'));
const fixture=(rows,net='9')=>['QRBT1;USD;1000;'+net+';12;PERIOD_M5',QR.header,
  ...rows.map((r,i)=>'2025.03.03 09:0'+i+':00;'+r),'END;'+rows.length].join('\n');
const fills=[
  '12;TEST;BUY;IN;0.1;100;0;-0.125;0;0;EA',
  '12;TEST;BUY;IN;0.2;100;0;-0.25;0;0;EA',
  '12;TEST;SELL;OUT;0.1;110;4;-0.125;0;0;EA',
  '12;TEST;SELL;OUT;0.2;110;6;-0.25;-0.125;-0.125;TP'
];
const run=QR.parse(fixture(fills));
const cost=QR.costScenario(demo,'6');
test('known impact on the synthetic fixture, plus net, fees and drawdown',()=>{
  const s=QR.stats(cost.trades,cost.start);
  assert.equal(s.net,1272.4);
  assert.equal(s.costs,-156);
  assert.equal(s.dd,772.5);
  assert.equal(cost.net,s.net);
  assert.equal(cost.diff,null);
  assert.equal(cost.dd,null);
});
test('additional cost uses closed volume once per position including partial fills',()=>{
  const snapshot=JSON.stringify(run);
  const changed=QR.costScenario(run,'2,50');
  const t=changed.trades[0];
  assert.deepEqual([t.net,t.volume,t.costs,t.fee,t.gross],[8.25,.3,-1.75,-.875,10]);
  assert.equal(JSON.stringify(run),snapshot);
  assert.equal(QR.costScenario(run,'30').trades[0].net,0);
  assert.equal(QR.stats(QR.costScenario(run,'31').trades,1000).loss,1);
});
test('cost entry rejects blank, zero, negative, excessive precision and non-decimals',()=>{
  for(const value of ['',0,'-3','-0.001','1e3','1.0.1','1,000.1',NaN,Infinity,'0.123456789',100000001])
    assert.throws(()=>QR.costScenario(run,value));
});
test('all six groupings reconcile on both sides',()=>{
  for(const mode of QR.modes){
    const items=QR.compareGroups(demo.trades,cost.trades,mode,true);
    const sum=fn=>Number(items.reduce((n,g)=>n+fn(g),0).toFixed(8));
    assert.equal(sum(g=>g.A.net),1344.4);
    assert.equal(sum(g=>g.B.net),1272.4);
    assert.equal(sum(g=>g.delta),-72);
    assert.equal(sum(g=>g.A.n),120);
  }
  assert.throws(()=>QR.groups(run.trades,'bad'));
});
test('missing buckets stay empty, zero P&L remains a real value',()=>{
  const a=run.trades[0];
  const b={...a,symbol:'DIFFERENT',net:0};
  const items=QR.compareGroups([a],[b],'symbol',true);
  assert.deepEqual(items.map(g=>[g.key,g.A?.net,g.B?.net,g.delta]),
    [['DIFFERENT',undefined,0,null],['TEST',9,undefined,null]]);
  const csv=QR.exportGroups(items,'symbol',true);
  assert.ok(csv.includes('DIFFERENT;;;;;1;0;0;-1;\r\n'));
  assert(!csv.includes('2025.'));
  assert(!csv.includes('undefined'));
  assert.equal(QR.compareGroups([a],[b],'side',true)[0].delta,-9);
  assert.equal(QR.compareGroups([a],[],'day',true)[0].delta,null);
});
test('only compatible, known currencies permit differences between reports',()=>{
  const unknown={...run,ccy:'u.m.'};
  assert.throws(()=>QR.comparable(run,{...run,ccy:'JPY'}),/Moedas/);
  assert.equal(QR.comparable(unknown,unknown),false);
  assert.equal(QR.comparable(unknown,QR.costScenario(unknown,1)),true);
  assert.equal(QR.compareGroups(run.trades,run.trades,'day',false)[0].delta,null);
});
test('sub-precision quantities and non-finite calculations cannot corrupt prices',()=>{
  const x=fixture(fills);
  for(const value of ['0.000000001','0.100000001','1'+'0'.repeat(307)])
    assert.throws(()=>QR.parse(x.replaceAll(';0.1;',';'+value+';')));
  assert.equal(QR.parse(x.replaceAll(';0.1;',';0.00000001;')).trades[0].open,100);
});
test('a repeated round trip with the same position ID is rejected',()=>{
  assert.throws(()=>QR.parse(fixture([...fills,...fills])),/duplicadas/);
});
test('generated summary omits trade details and rejects unsafe labels',()=>{
  const csv=QR.exportGroups(QR.compareGroups(run.trades,null,'day',false),'day',false);
  assert.equal(csv,'day;a_positions;a_win_pct;a_net;a_costs\r\n1;1;100;9;-1\r\n');
  assert.throws(()=>QR.exportGroups([{key:'=1+1',A:null,B:null}],'symbol',false));
});
test('deterministic cent ledger agrees with grouped fees across varying lot sizes',()=>{
  const trades=[];
  let seed=907, cents=0, extraCents=0;
  const next=()=>{ seed=seed*16807%2147483647; return seed; };
  for(let i=0;i<500;i++){
    const units=next()%100+1, value=next()%5001-2500;
    cents+=value;extraCents+=units*7;
    trades.push({...run.trades[0],volume:units/100,net:value/100,
      side:i%2?'BUY':'SELL',symbol:'T'+(i%7)});
  }
  const b=QR.costScenario({...run,trades},'7');
  assert.equal(b.net,(cents-extraCents)/100);
  for(const mode of ['side','symbol']){
    const groups=QR.compareGroups(trades,b.trades,mode,true);
    assert.equal(groups.reduce((n,g)=>n+Math.round(g.delta*100),0),-extraCents);
  }
});
