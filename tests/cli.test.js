// SPDX-License-Identifier: MIT
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'), demo='examples/demo.csv';
const cli=(...args)=>spawnSync(process.execPath,['tools/audit.js',...args],{cwd:root,encoding:'utf8'});
function variant(t,modify){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qr-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'private-name.csv');
  fs.writeFileSync(file,modify(fs.readFileSync(path.join(root,demo),'utf8')));
  return file;
}

test('CLI emits aggregate JSON without file names, symbols, dates or execution rows by default',()=>{
  const r=cli(demo,'--cost','6');
  assert.equal(r.status,0);
  const data=JSON.parse(r.stdout);
  assert.deepEqual([data.a.net,data.b.net,data.netBMinusA],[1344.4,1272.4,-72]);
  assert(!/demo|2025|trades|price|volume|position_id/i.test(r.stdout));
});
test('CLI accepts two exports and a grouping, with reproducible CSV',()=>{
  const r=cli(demo,demo,'--group','day','--csv');
  assert.equal(r.status,0);
  assert.equal(r.stdout.trim().split('\r\n').length,6);
  assert.match(r.stdout,/1;24;66\.66666667;665\.5;-16\.8;24;66\.66666667;665\.5;-16\.8;0/);
  const json=JSON.parse(cli(demo,'--group','reason').stdout);
  assert.deepEqual(json.groups.map(g=>g.key),['SL','TP']);
});
test('CLI mismatch exits 2 and keeps the computed totals',t=>{
  const file=variant(t,s=>s.replace('1344.40','1345.40'));
  const r=cli(file);
  assert.equal(r.status,2);
  assert.equal(JSON.parse(r.stdout).a.differenceFromFile,-1);
  assert.ok(r.stderr.includes('Net differs'));
  assert(!r.stderr.includes('private-name'));
});
test('CLI errors have empty stdout and do not echo the input path',t=>{
  const other=variant(t,s=>s.replace('USD','JPY'));
  for(const args of [[demo,other],[demo,demo,'--cost',2],[demo,'--group','bad'],
    [demo,'--csv'],['private-name.txt'],[demo,'--cost','0'],[demo,'--cost']]){
    const r=cli(...args);
    assert.equal(r.status,1);
    assert.equal(r.stdout,'');
    assert(!r.stderr.includes('private-name'));
  }
});
test('CLI handles empty runs and HTML currency uncertainty',t=>{
  const file=variant(t,s=>s.replace('1344.40','0').split('\n').slice(0,2).join('\n')+'\nEND;0');
  const empty=JSON.parse(cli(demo,file).stdout);
  assert.equal(empty.netBMinusA,null);
  assert.equal(empty.b.profitFactor,null);
  const tr=data=>'<tr><td>'+data.split('|').join('</td><td>')+'</td></tr>';
  const html=variant(t,()=>'<html><table>'+
    tr('Time|Deal|Symbol|Type|Direction|Volume|Price|Order|Commission|Swap|Profit|Balance')+
    tr('2025.02.01 00:00:00|1||balance|||||||100|100')+
    tr('2025.02.01 00:01:00|2|TEST|buy|in|1|1|10|0|0|0|100')+
    tr('2025.02.01 00:02:00|3|TEST|sell|out|1|2|11|0|0|1|101')+'</table></html>');
  const r=cli(html,demo,'--group','month');
  assert.equal(r.status,0);
  const report=JSON.parse(r.stdout);
  assert.equal(report.a.profitFactor,'Infinity');
  assert.equal(report.netBMinusA,null);
  assert.equal(report.groups[1].netBMinusA,null);
  assert.match(r.stderr,/Unknown currency/);
});
