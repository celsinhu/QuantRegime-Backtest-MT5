// SPDX-License-Identifier: MIT
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  const exact=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:8});
  const f=x=>x===null?'—':x===Infinity?'∞':fmt.format(x);
  const pct=x=>x===null?'—':f(x)+'%';
  const signed=x=>(x>0?'+':'')+f(x);
  const tone=x=>x>0?'up':x<0?'down':'';
  const day=s=>s.slice(0,10).split('-').reverse().join('/');
  const months=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const month=k=>months[+k.slice(5,7)-1]+'/'+k.slice(2,4);
  const sides={BUY:'Compra',SELL:'Venda'};
  const span=rows=>rows.length?day(rows[0].end)+' – '+day(rows[rows.length-1].end):'Sem operações';
  const sample=QR.parse($('synthetic').textContent);
  const colors=['#007f6b','#4669bf'];
  const perPage=12;
  let A=sample,B=null,sets=[],page=0,metric='curve',generation=0;
  function add(parent,name,text,css=''){
    const el=document.createElement(name);
    el.textContent=text; el.className=css; parent.append(el); return el;
  }
  function card(name,value,help,css=''){
    const el=add($('cards'),'div','','card');
    add(el,'span',name); add(el,'b',value,css); add(el,'small',help);
  }
  function options(id,values,description,format){
    const el=$(id); const prev=el.value;
    el.replaceChildren(new Option(description,''));
    for (const v of [...values].sort()) el.add(new Option(format(v),v));
    if(values.has(prev)) el.value=prev;
  }
  function configure(reset=false){
    if(reset) for(const id of ['month','symbol','side']) $(id).value='';
    const symbols=new Set(),dates=new Set();
    for(const r of [A,B]) if(r) for(const t of r.trades) {
      symbols.add(t.symbol); dates.add(t.end.slice(0,7));
    }
    options('symbol',symbols,'Todos os ativos',s=>s);
    options('month',dates,'Todos os meses',month);
    $('error').hidden=true;
    render();
  }
  async function load(which){
    const el=$('load'+which),file=el.files[0];
    if(!file) return;
    const requestId=++generation;
    el.value='';
    try {
      if(file.size>32*1024*1024) throw Error('Limite de 32 MiB. Reduza o período do teste.');
      const data=QR.parse(QR.decode(await file.arrayBuffer()));
      if(requestId!==generation) return;
      if(which==='A') { A=data; B=null; configure(true); }
      else {
        if(A.ccy!==data.ccy && A.ccy!=='u.m.' && data.ccy!=='u.m.')
          throw Error('Moedas diferentes. Compare testes na mesma moeda.');
        B=data; configure();
      }
    } catch(e) {
      if(requestId!==generation) return;
      $('error').textContent='Teste '+which+' não carregado. '+e.message+' A visualização anterior foi mantida.';
      $('error').hidden=false;
    }
  }
  function render(){
    page=0;
    const filters=['side','month','symbol'].map(id=>$(id).value);
    sets=[A,B].filter(Boolean).map((r,i)=>{
      const rows=QR.filter(r.trades,...filters);
      return {name:i?'B':'A',rows,...QR.stats(rows,r.start),r};
    });
    const a=sets[0],status=$('info'),warnings=[];
    status.replaceChildren();
    if(A===sample || A.trades.some(t=>t.symbol==='DEMO')) add(status,'strong','DADOS SINTÉTICOS','badge');
    const symbols=[...new Set(a.rows.map(t=>t.symbol))];
    add(status,'b',['A',symbols.length===1?symbols[0]:symbols.length+' ativos',A.period,A.ccy].filter(Boolean).join(' · '));
    add(status,'span',span(a.rows));
    $('cards').replaceChildren();
    card('Resultado líquido',signed(a.net),pct(a.ret)+' sobre o inicial',tone(a.net));
    card('Taxa de acerto',pct(a.win),a.wins+' ganhos · '+a.loss+' perdas');
    card('Fator de lucro',f(a.pf),'Média de '+f(a.mean)+' por operação');
    card('Drawdown máximo',f(a.dd),pct(a.ddPct)+' de queda máxima',a.dd?'down':'');
    card('Operações',String(a.n),'Perdas seguidas · '+a.streak);
    $('comparison').hidden=!B;
    $('runs').replaceChildren();
    for(const s of sets){
      const r=s.r;
      if(Math.abs(r.diff)>0.005) warnings.push('Teste '+s.name+' com diferença de '+signed(r.diff)+' entre o painel e o MT5 ('+f(r.net)+'). Revise custos separados e arredondamentos antes de usar os resultados.');
      if(!s.n) warnings.push('Nenhuma operação encerrada em '+s.name+' para esta seleção.');
      const tr=add($('runs'),'tr','');
      [s.name+' · '+r.ccy,span(s.rows),f(r.start),s.n,pct(s.win),signed(s.net),pct(s.ret),f(s.pf),f(s.dd)].forEach((v,i)=>add(tr,'td',v,i===5?tone(s.net):''));
    }
    if(B && (A.ccy==='u.m.'||B.ccy==='u.m.')) warnings.push('HTML sem moeda identificada. Confira se os dois depósitos usam a mesma moeda.');
    if(B && A===sample) warnings.push('O teste A ainda é o exemplo sintético. Abra um arquivo em A para substituir a demonstração.');
    $('warning').textContent=warnings.join(' '); $('warning').hidden=!warnings.length;
    $('checks').textContent='A · Saldo inicial '+f(A.start)+'  /  final '+f(A.start+a.net)+'  ·  Comissão, swap e taxas '+signed(a.costs)+'  ·  Zeradas '+a.flat+
      (filters.some(Boolean)?'  ·  Curva recalculada com os filtros.':
      (A.dd===null?'':'  ·  DD de patrimônio no MT5 '+f(A.dd))+
      (Math.abs(A.diff)<=.005?'  ·  Total conferido com o arquivo.':''));
    chart(); groups(); table();
  }
  function groups(){
    const mode=$('group').value, list=QR.groups(sets[0].rows,mode),bins=$('bins');
    bins.replaceChildren();
    const top=add(bins,'div','','bin');
    for(const s of ['Grupo','Operações','Líquido','Acerto']) add(top,'span',s);
    top.firstChild.style.textAlign='left';top.children[1].style.textAlign='left';
    const max=list.reduce((m,g)=>Math.max(m,Math.abs(g.net)),1);
    for(const g of list){
      const k=g.key,caption=mode==='month'?month(k):mode==='day'?['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][+k]:mode==='side'?sides[k]:k;
      const row=add(bins,'div','','bin');
      add(row,'div',caption);
      const box=add(row,'div','');box.style.cssText='display:grid;grid-template-columns:30px 1fr;align-items:center;gap:4px';
      add(box,'small',String(g.n));
      const bar=add(add(box,'i',''),'em','');
      bar.style.width=(50*Math.abs(g.net)/max)+'%';
      bar.style[g.net<0?'right':'left']='50%';
      bar.style.background=g.net<0?'#dc7767':colors[0];
      add(row,'b',signed(g.net),tone(g.net));add(row,'span',Math.round(g.win)+'%');
    }
    $('basis').textContent=mode==='month'?'Mês de encerramento':mode==='side'?'Direção da posição':'Abertura no horário do servidor';
    $('basis').style.marginTop='14px';
  }
  function chart(){
    const svg=$('chart'),width=svg.clientWidth,height=svg.clientHeight;
    if(!width || !sets.length) return;
    const drawdown=metric==='drops';
    $('chartName').textContent=drawdown?'Queda desde o pico':'Saldo por operação';
    svg.setAttribute('aria-label',$('chartName').textContent);
    svg.replaceChildren();$('legend').replaceChildren(); $('tip').hidden=true;
    const node=(tag,attrs,parent=svg)=>{
      const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
      parent.append(n);return n;
    };
    let lo=Infinity,hi=-Infinity,cap=1;
    for(const s of sets){
      for(const n of s[metric]) { lo=Math.min(lo,n); hi=Math.max(hi,n); }
      cap=Math.max(cap,s.n);
      add($('legend'),'span',s.name+' · '+s.n+' operações · '+s.r.ccy);
    }
    const pad=Math.max((hi-lo)*.08,.01);
    hi+=pad;lo-=pad;
    const label=x=>Math.abs(x)>999999 ? (x/1e6).toFixed(2)+' M' :
      (hi-lo<8?f(x):Math.round(x).toLocaleString('pt-BR'));
    const left=12+7*Math.max(label(lo).length,label(hi).length),right=width-19,top=16,bottom=height-29;
    const x=i=>left+i/cap*(right-left),y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
    const tag=(v,px,py,anchor='end')=>{node('text',{x:px,y:py,'text-anchor':anchor,'font-size':11,fill:'#617482'}).textContent=v;};
    for(let i=0;i<=4;i++){
      const val=lo+(hi-lo)*i/4;
      node('line',{x1:left,x2:right,y1:y(val),y2:y(val),stroke:'#e4ebee'});
      tag(label(val),left-8,y(val)+4);
    }
    const ticks=Math.min(cap,width<420?4:6);
    for(let i=0;i<=ticks;i++){
      const n=Math.round(cap*i/ticks);tag(n,x(n),height-5,'middle');
    }
    const gradient=node('linearGradient',{id:'shade',x1:0,x2:0,y1:0,y2:1},node('defs',{}));
    const lineColor=drawdown?'#bf503d':colors[0];
    node('stop',{offset:'0%','stop-color':lineColor,'stop-opacity':.18},gradient);
    node('stop',{offset:'100%','stop-color':lineColor,'stop-opacity':.01},gradient);
    for(const [idx,s] of sets.entries()){
      const data=s[metric],color=idx?colors[1]:lineColor;
      const path=data.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
      if(!idx) node('path',{d:path+' L'+x(s.n)+' '+bottom+' L'+left+' '+bottom+' Z',fill:'url(#shade)'});
      node('path',{d:path,stroke:color,'stroke-width':2.2,fill:'none','stroke-linejoin':'round'});
      node('circle',{cx:x(s.n),cy:y(data[s.n]),r:4,fill:color,stroke:'white','stroke-width':1.5});
    }
    const guide=node('line',{y1:top,y2:bottom,stroke:'#667983','stroke-dasharray':'3 4',visibility:'hidden'});
    svg.onpointermove=e=>{
      const pos=e.clientX-svg.getBoundingClientRect().left;
      const i=Math.max(0,Math.min(cap,Math.round(cap*(pos-left)/(right-left))));
      guide.setAttribute('x1',x(i));guide.setAttribute('x2',x(i));guide.setAttribute('visibility','visible');
      const tip=$('tip');
      tip.textContent=(i?'Operação '+i:'Início')+'\n'+sets.filter(s=>i<=s.n).map(s=>s.name+'   '+f(s[metric][i])+(i?'   '+day(s.rows[i-1].end):'')).join('\n');
      tip.hidden=false;tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,x(i)+5))+'px';
    };
    svg.onpointerleave=()=>{guide.setAttribute('visibility','hidden');$('tip').hidden=true;};
  }
  function table(){
    const rows=sets[0].rows,offset=page*perPage,tbody=$('trades');
    tbody.replaceChildren();
    rows.slice(offset,offset+perPage).forEach((r,j)=>{
      const tr=add(tbody,'tr','');
      [offset+j+1,day(r.start)+r.start.slice(10),day(r.end)+r.end.slice(10),r.symbol,sides[r.side],
       exact.format(r.volume),exact.format(r.open),exact.format(r.close),r.reason==='OTHER'?'Outro':r.reason,
       signed(r.costs),signed(r.net)].forEach((v,i)=>add(tr,'td',v,i===10?tone(r.net):''));
    });
    $('prev').disabled=page===0;$('next').disabled=offset+perPage>=rows.length;
    $('page').textContent=rows.length?(offset+1)+'–'+Math.min(offset+perPage,rows.length)+' de '+rows.length:'Sem operações';
    $('download').disabled=!rows.length;
  }
  $('prev').onclick=()=>{page--;table();};
  $('next').onclick=()=>{page++;table();};
  $('download').onclick=()=>{
    const url=URL.createObjectURL(new Blob(['\uFEFF',QR.exportTrades(sets[0].rows)],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='QR_operacoes_A.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  $('group').onchange=groups;
  for(const k of ['month','symbol','side']) $(k).onchange=render;
  for(const id of ['bal','drop']) $(id).onclick=()=>{
    metric=id==='bal'?'curve':'drops';
    for(const key of ['bal','drop']) $(key).classList.toggle('active',id===key);
    chart();
  };
  for(const name of ['A','B']) $('load'+name).onchange=()=>load(name);
  $('reset').onclick=()=>{generation++;A=sample;B=null;$('group').value='month';$('bal').click();configure(true);};
  $('remove').onclick=()=>{generation++;B=null;configure();};
  new ResizeObserver(chart).observe($('plot'));
  configure(true);
})();
