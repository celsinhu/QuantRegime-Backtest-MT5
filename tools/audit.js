#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Local processing only. No paths, position IDs, fills or comments in output.
'use strict';
const fs = require('node:fs');
const QR = require('../viewer/audit.js');

const usage = [
  'node tools/audit.js A [B | --cost AMOUNT] [--group MODE] [--csv]',
  'A and B are local QRBT1 or detailed MT5 HTML files.',
  '--cost  Add a positive round-trip charge per closed lot in A, creating a simulated B.',
  '--group  '+QR.modes.join(' | '),
  '--csv  Print the selected groups as semicolon CSV instead of a JSON summary.',
  'Exit codes: 0 success, 1 invalid input, 2 net mismatch (output is still written).'
].join('\n');

function argumentsFor(argv) {
  const files=[], flags=new Set();
  let group=null,cost=null,end=false;
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(end || !arg.startsWith('-')) { files.push(arg); continue; }
    if(arg==='--'){ end=true; continue; }
    if(flags.has(arg)) throw Error('Repeated option.');
    flags.add(arg);
    if(arg==='--csv') continue;
    if(arg==='--group' && QR.modes.includes(argv[i+1])) group=argv[++i];
    else if(arg==='--cost' && i+1<argv.length) cost=argv[++i];
    else throw Error(usage);
  }
  if(!files.length || files.length>2 || (files.length===2 && cost!==null) ||
     (flags.has('--csv') && !group)) throw Error(usage);
  return {files,group,cost,csv:flags.has('--csv')};
}

function read(path,slot) {
  let bytes;
  try {
    const stat=fs.statSync(path);
    if(!stat.isFile() || stat.size>QR.maxBytes) throw Error();
    bytes=fs.readFileSync(path);
  } catch {
    throw Error(slot+' must be a readable regular file up to 32 MiB.');
  }
  return QR.parse(QR.decode(bytes));
}

const round=x=>x===null ? null : Number(x.toFixed(8));
function report(data) {
  const s=QR.stats(data.trades,data.start);
  return {
    source:data.format, currency:data.ccy==='u.m.' ? null : data.ccy, start:data.start,
    positions:s.n, wins:s.wins, losses:s.loss, flat:s.flat, winPct:round(s.win),
    net:s.net, costs:s.costs, returnPct:round(s.ret), mean:round(s.mean),
    profitFactor:s.pf===Infinity?'Infinity':round(s.pf), lossStreak:s.streak,
    balanceDrawdown:s.dd, balanceDrawdownPct:round(s.ddPct), testerEquityDrawdown:data.dd,
    differenceFromFile:data.diff, extraCostPerLot:data.perLot??null
  };
}
function bucket(g) {
  return g && {positions:g.n,winPct:round(g.win),net:g.net,costs:g.costs};
}

function main(argv) {
  if(argv.length===1 && argv[0]==='--help'){ console.log(usage); return; }
  const {files,group,cost,csv}=argumentsFor(argv);
  const a=read(files[0],'A');
  const b=cost!==null?QR.costScenario(a,cost):files[1]?read(files[1],'B'):null;
  const comparable=QR.comparable(a,b);
  if(!comparable) console.error('Unknown currency. Monetary differences omitted.');
  const rows=group ? QR.compareGroups(a.trades,b?.trades,group,comparable) : [];
  const output={a:report(a)};
  if(b) {
    output.b=report(b);
    output.netBMinusA=comparable && output.a.positions && output.b.positions ?
      round(output.b.net-output.a.net) : null;
  }
  if(group){
    output.group=group;
    output.groups=rows.map(({key,A,B,delta})=>({
      key,a:bucket(A),...(b ? {b:bucket(B),netBMinusA:delta} : {})
    }));
  }
  if([a,b].some(x=>x && x.diff!==null && Math.abs(x.diff)>.005)){
    console.error('Net differs from the file reference. Check costs and cash adjustments.');
    process.exitCode=2;
  }
  if(csv) process.stdout.write(QR.exportGroups(rows,group,!!b));
  else console.log(JSON.stringify(output,null,2));
}

try { main(process.argv.slice(2)); }
catch(e){ console.error(e.message); process.exitCode=1; }
