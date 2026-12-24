// SPDX-License-Identifier: MIT
// Plain JavaScript. No network, browser storage or dependencies.
const QR = (() => {
  'use strict';
  const header = 'time;position;symbol;side;entry;volume;price;profit;commission;swap;fee;reason';
  const check = (ok, msg) => { if (!ok) throw new Error(msg); };
  const money = x => {
    const rounded = Math.round(x * 1e8) / 1e8;
    check(Number.isFinite(rounded),'Valor fora do intervalo numérico.');
    return rounded || 0;
  };
  const maxBytes=32*1024*1024;
  function num(s) {
    const clean = String(s).trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
    check(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean) && Number.isFinite(+clean),
      'Valor numérico ausente ou ambíguo.');
    check(Number.isFinite(+clean*1e8),'Valor fora do intervalo numérico.');
    return +clean;
  }
  function stamp(s) {
    const m = /^(\d{4})[.-](\d\d)[.-](\d\d) (\d\d):(\d\d):(\d\d)$/.exec(s);
    check(m, 'Horário inválido. Use AAAA.MM.DD HH:MM:SS.');
    const iso = m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]+':'+m[5]+':'+m[6];
    const d = Date.parse(iso+'Z'); // Preserve broker wall time, no timezone conversion.
    check(Number.isFinite(d) && new Date(d).toISOString().slice(0,19)===iso,'Data inválida.');
    return iso.replace('T',' ');
  }
  function label(s) {
    check(typeof s==='string' && /^[a-zA-Z0-9._#][a-zA-Z0-9._#+-]{0,63}$/.test(s),
      'Identificador inválido ou símbolo incompatível.');
    return s;
  }
  function deal(fields) {
    check(fields.length===12, 'Linha incompleta. São necessárias 12 colunas.');
    const [date,id,symbol,side,entry,v,p,g,c,s,f,reason] = fields;
    check(/^[1-9]\d*$/.test(id),'Identificador de posição inválido.');
    check(['IN','OUT'].includes(entry) && ['BUY','SELL'].includes(side),
      'Tipo ou direção da execução incompatível.');
    check(['SL','TP','SO','EA','OTHER'].includes(reason),'Motivo de saída inválido.');
    const volume=num(v), price=num(p);
    check(volume>0 && price>0 && money(volume)===volume && money(price)===price &&
      Number.isSafeInteger(Math.round(volume*1e8)),
      'Volume ou preço inválido. Use até oito casas decimais.');
    return {time:stamp(date), id,symbol:label(symbol),side,entry,volume,price,
      gross:num(g),commission:num(c),swap:num(s),fee:num(f),reason};
  }
  // One round trip = first fill to complete flat by position ID. Netting
  // reversals in a single fill are rejected rather than allocating costs by guess.
  function pair(fills) {
    const open=new Map(), closed=new Set(), trades=[];
    let last='';
    for (const d of fills) {
      check(d.time>=last,'Execuções fora da ordem cronológica.');
      last=d.time;
      let a=open.get(d.id);
      if (!a) {
        check(!closed.has(d.id),'Identificador de posição já encerrada. Verifique linhas duplicadas.');
        check(d.entry==='IN','Saída sem entrada. Confira o período do relatório.');
        a={start:d.time, symbol:d.symbol,side:d.side,volume:0,closed:0,
           entryValue:0,exitValue:0,gross:0,commission:0,swap:0,fee:0};
        open.set(d.id,a);
      }
      check(a.symbol===d.symbol && (d.entry==='IN')===(a.side===d.side),
        'Execuções inconsistentes para a mesma posição.');
      for (const k of ['gross','commission','swap','fee']) a[k]=money(a[k]+d[k]);
      if (d.entry==='IN') {
        a.volume=money(a.volume+d.volume);
        a.entryValue+=d.volume*d.price;
      } else {
        a.closed=money(a.closed+d.volume);
        a.exitValue+=d.volume*d.price;
        check(a.closed<=a.volume,'Volume de saída acima do volume aberto.');
        if (a.closed===a.volume) {
          const costs=money(a.commission+a.swap+a.fee);
          trades.push({start:a.start,end:d.time,symbol:a.symbol,side:a.side,
            volume:a.volume,open:money(a.entryValue/a.volume),close:money(a.exitValue/a.volume),
            reason:d.reason,gross:a.gross,costs,net:money(a.gross+costs),
            commission:a.commission,swap:a.swap,fee:a.fee});
          open.delete(d.id);
          closed.add(d.id);
        }
      }
    }
    check(!open.size,'Há posições em aberto. Use um teste completo, com todas as saídas.');
    return trades;
  }
  function dataset(meta,fills) {
    check(meta.start>0 && (meta.dd===null||meta.dd>=0),'Depósito ou drawdown inválido.');
    const trades=pair(fills);
    const diff=money(trades.reduce((v,t)=>v+t.net,0)-meta.net);
    return {...meta,trades,diff};
  }
  function csv(raw) {
    const lines=raw.trim().split(/\r?\n/);
    const m=lines.shift().split(';');
    check(m.length===6 && m[0]==='QRBT1' && lines.shift()===header,
      'Use um CSV QRBT1 do testador ou um relatório detalhado do MT5 em HTML.');
    check(lines.pop()==='END;'+(lines.length), 'CSV incompleto. Confira a última linha e a contagem de execuções.');
    return dataset({format:'QRBT1',ccy:label(m[1]),start:num(m[2]),net:num(m[3]),
      dd:m[4]==='NA'?null:num(m[4]),period:label(m[5]).replace(/^PERIOD_/,'')},
      lines.map((line,i)=>{
        try { return deal(line.split(';')); }
        catch(e) { throw new Error('Linha '+(i+3)+' · '+e.message); }
      }));
  }
  // Read table text only. Never insert the report, scripts, links, or images into the DOM.
  function cells(row) {
    return row.split(/<t[dh]\b[^>]*>/i).slice(1).map(c=>c.split(/<\/t[dh]>/i)[0]
      .replace(/<[^>]*>/g,'').replace(/&(?:nbsp|#160|#xA0);/ig,' ').trim());
  }
  function key(x) {
    return x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase()
      .replace(/[\s.:・]/g,'');
  }
  function html(raw) {
    // MT5 Strategy Tester, detailed Deals table. The Order column is *not* a
    // position ID. In this format only one open position per symbol is unambiguous.
    const fills=[], active=new Map();
    let cols=null, start=null, balance=null, counter=0;
    check(/<\/html\s*>/i.test(raw),'Relatório HTML incompleto.');
    const amount = x=>x==='' ? '0' : x;
    for (const fragment of raw.split(/<tr\b[^>]*>/i).slice(1)) {
      const row=cells(fragment.split(/<\/tr\s*>/i)[0]);
      if (!cols) {
        if (row.length<11) continue;
        const h=row.map(key);
        const find=(...words)=>h.findIndex(v=>words.includes(v));
        const bal=find('balance','saldo','残高');
        const profit=find('profit','lucro','lucro/prejuizo','損益','利益');
        const swap=find('swap','スワップ','スワップポイント');
        const comm=find('commission','comissao','手数料');
        const fee=find('fee','taxa','料金');
        if (bal>0 && profit>0 && swap>0 && comm>0 &&
            ['time','horario','hora','tempo','data/hora','時間','時刻','日時'].includes(h[0]) &&
            ['symbol','simbolo','ativo','銘柄','通貨ペア','シンボル'].includes(h[2]))
          cols={bal,profit,swap,comm,fee};
        continue;
      }
      if (!/^\d{4}[.-]\d\d[.-]\d\d/.test(row[0]||'')) {
        // A malformed timestamp must not silently drop a pair of deals.
        check(!row[4] || !['in','out','entrada','saida','新規','決済'].includes(key(row[4])),
          'Data inválida na tabela de negócios.');
        continue;
      }
      check(row.length>cols.bal,'Linha incompleta na tabela de negócios.');
      const type=key(row[3]), dir=key(row[4]);
      if (['balance','saldo','入金','残高'].includes(type)) {
        check(start===null && !fills.length,'Depósitos extras e retiradas não são suportados.');
        start=num(row[cols.bal]); balance=start; continue;
      }
      check(start!==null,'Depósito inicial ausente na tabela de negócios.');
      const side=({buy:'BUY',compra:'BUY',sell:'SELL',venda:'SELL','買い':'BUY','売り':'SELL','買':'BUY','売':'SELL'})[type];
      const leg=({in:'IN',entrada:'IN',out:'OUT',saida:'OUT','新規':'IN','決済':'OUT'})[dir];
      check(side && leg,'Tipo de negócio incompatível. Prefira exportar o CSV QRBT1.');
      const symbol=label(row[2]);
      if (leg==='IN') {
        check(!active.has(symbol),'Entradas simultâneas no mesmo ativo. Use QRBT1 para preservar o ID de posição.');
        active.set(symbol,{id:String(++counter),volume:num(row[5])});
      }
      const a=active.get(symbol);
      check(a,'O relatório contém uma saída sem entrada.');
      if (leg==='OUT') {
        a.volume=money(a.volume-num(row[5]));
        if (a.volume===0) active.delete(symbol);
      }
      const note=(row[cols.bal+1]||'').match(/^(sl|tp|so)(?:\s|$)/i);
      fills.push(deal([row[0],a.id,symbol,side,leg,row[5],row[6],amount(row[cols.profit]),
        amount(row[cols.comm]),amount(row[cols.swap]),cols.fee<0?'0':amount(row[cols.fee]),
        note ? note[1].toUpperCase() : 'OTHER']));
      balance=num(row[cols.bal]);
    }
    check(cols && start!==null,'Tabela de negócios não reconhecida. Use o relatório detalhado do testador.');
    return dataset({format:'MT5 HTML',ccy:'u.m.',start,net:money(balance-start),dd:null,period:''},fills);
  }
  function parse(raw) {
    const text=raw.replace(/^\uFEFF/,'').trim();
    return text.startsWith('<') ? html(text) : csv(text);
  }
  function decode(input) {
    const bytes=new Uint8Array(input);
    check(bytes.length<=maxBytes,'Limite de 32 MiB. Reduza o período do teste.');
    const encoding=bytes[0]===0xfe && bytes[1]===0xff ? 'utf-16be' :
      (bytes[0]===0xff && bytes[1]===0xfe || bytes[1]===0) ? 'utf-16le' : 'utf-8';
    return new TextDecoder(encoding,{fatal:true}).decode(bytes);
  }
  function stats(rows,start) {
    let pos=0,neg=0,wins=0,loss=0,costs=0,run=0,streak=0,peak=start,dd=0,ddPct=0;
    const curve=[start],drops=[0];
    for(const r of rows) {
      if(r.net>0){ pos+=r.net; wins++; }
      if(r.net<0){ neg-=r.net; loss++; }
      run=r.net<0 ? run+1 : 0;
      streak=Math.max(streak,run);
      costs+=r.costs;
      const bal=money(start+pos-neg);
      peak=Math.max(peak,bal);
      const dip=money(peak-bal);
      dd=Math.max(dd,dip);
      if(peak>0) ddPct=Math.max(ddPct,100*dip/peak);
      curve.push(bal);drops.push(-dip);
    }
    const n=rows.length,net=money(pos-neg);
    return {n,wins,loss,flat:n-wins-loss,net,costs:money(costs),dd,ddPct,streak,curve,drops,
      pf:neg>0 ? pos/neg : pos>0 ? Infinity : null,win:n?100*wins/n:null,
      mean:n?net/n:null,ret:start>0?net*100/start:null};
  }
  function filter(rows,side,month,symbol) {
    return rows.filter(t=>(!side || t.side===side) && (!month || t.end.slice(0,7)===month)
      && (!symbol || t.symbol===symbol));
  }
  const modes=Object.freeze(['month','day','hour','side','symbol','reason']);
  function groups(rows,mode) {
    check(modes.includes(mode),'Agrupamento desconhecido.');
    const bins=new Map();
    for(const t of rows){
      const k=mode==='month'? t.end.slice(0,7) : mode==='hour'?t.start.slice(11,13)+'h' :
        mode==='day'?String(new Date(t.start.slice(0,10)+'T00:00:00Z').getUTCDay()) : t[mode];
      if(!bins.has(k)) bins.set(k,[]);
      bins.get(k).push(t);
    }
    return Array.from(bins.keys()).sort().map(k=>({key:k,...stats(bins.get(k),0)}));
  }
  // Simulate one extra round-trip fee per lot, after pairing all partial fills.
  // Keep the original tester reference and equity DD on A only.
  function costScenario(source,amount) {
    const raw=String(amount).trim();
    check(/^\d+(?:[.,]\d{1,8})?$/.test(raw) && num(raw)>0 && num(raw)<=1e8,
      'Informe um custo positivo de até 100.000.000, com até oito casas decimais.');
    const perLot=num(raw);
    const trades=source.trades.map(t=>{
      const extra=money(t.volume*perLot);
      return {...t,fee:money(t.fee-extra),costs:money(t.costs-extra),net:money(t.net-extra)};
    });
    const net=money(trades.reduce((sum,t)=>sum+t.net,0));
    return {format:'scenario',perLot,ccy:source.ccy,start:source.start,period:source.period,
      net,dd:null,diff:null,trades};
  }
  function comparable(a,b) {
    if(!b || b.format==='scenario') return true;
    if(a.ccy==='u.m.' || b.ccy==='u.m.') return false;
    check(a.ccy===b.ccy,'Moedas diferentes. Compare testes na mesma moeda.');
    return true;
  }
  // Match by key. An absent bucket is not a zero-P&L observation.
  function compareGroups(a,b,mode,allowDelta) {
    const buckets=rows=>new Map(groups(rows,mode).map(g=>[g.key,g]));
    const left=buckets(a), right=buckets(b||[]);
    return [...new Set([...left.keys(),...right.keys()])].sort().map(key=>{
      const A=left.get(key)||null, B=right.get(key)||null;
      return {key,A,B,delta:allowDelta && A && B ? money(B.net-A.net) : null};
    });
  }
  function exportGroups(items,mode,withB) {
    check(modes.includes(mode),'Agrupamento desconhecido.');
    const cols=s=>['positions','win_pct','net','costs'].map(k=>s+'_'+k);
    const cells=g=>g ? [g.n,money(g.win),g.net,g.costs] : ['','','',''];
    const names=[mode,...cols('a')];
    if(withB) names.push(...cols('b'),'net_b_minus_a');
    const lines=items.map(({key,A,B,delta})=>{
      const row=[label(key),...cells(A)];
      if(withB) row.push(...cells(B),delta);
      return row.join(';');
    });
    return [names.join(';'),...lines].join('\r\n')+'\r\n';
  }
  function exportTrades(rows){
    const names=['start','end','symbol','side','volume','open','close','reason','gross','commission','swap','fee','costs','net'];
    return [names.join(';'), ...rows.map(r=>names.map(k=>r[k]).join(';'))].join('\r\n')+'\r\n';
  }
  return {parse,decode,stats,filter,groups,exportTrades,header,
    maxBytes,costScenario,comparable,compareGroups,exportGroups,modes};
})();
if (typeof module!=='undefined' && module.exports) module.exports=QR;
