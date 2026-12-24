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
  let A=sample,B=null,sets=[],page=0,metric='curve',generation=0,breakdown=[];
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
  function showScenario(show){
    $('simBox').hidden=!show;
    $('simToggle').setAttribute('aria-expanded',String(show));
    $('costLabel').textContent=A.ccy+' por lote';
    $('simulate').textContent=B?'Substituir B pelo cenário':'Criar cenário B';
    if(show) $('cost').focus();
  }
  function showError(message){
    $('error').textContent=message+' A visualização anterior foi mantida.';
    $('error').hidden=false;
  }
  async function load(which,file){
    if(!file) return;
    const requestId=++generation;
    try {
      if(file.size>QR.maxBytes) throw Error('Limite de 32 MiB. Reduza o período do teste.');
      const data=QR.parse(QR.decode(await file.arrayBuffer()));
      if(requestId!==generation) return;
      if(which==='B') QR.comparable(A,data);
      showScenario(false);
      if(which==='A') { A=data; B=null; $('cost').value='6'; configure(true); }
      else { B=data; configure(); }
    } catch(e) {
      if(requestId!==generation) return;
      showError('Teste '+which+' não carregado. '+e.message);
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
    $('panels').classList.toggle('comparing',!!B);
    $('compareTitle').textContent=B?.perLot?'A × cenário de custos':'Comparação dos testes';
    $('impact').replaceChildren();
    $('runs').replaceChildren();
    for(const s of sets){
      const r=s.r;
      if(Math.abs(r.diff)>0.005) warnings.push('Teste '+s.name+' com diferença de '+signed(r.diff)+' entre o painel e o MT5 ('+f(r.net)+'). Revise custos separados e arredondamentos antes de usar os resultados.');
      if(!s.n) warnings.push('Nenhuma operação encerrada em '+s.name+' para esta seleção.');
      const tr=add($('runs'),'tr','');
      [s.name+(r.perLot?' simulado':'')+' · '+r.ccy,span(s.rows),f(r.start),s.n,pct(s.win),signed(s.net),signed(s.costs),pct(s.ret),f(s.pf),f(s.dd)].forEach((v,i)=>add(tr,'td',v,i===5?tone(s.net):''));
    }
    if(B && !QR.comparable(A,B)) warnings.push('HTML sem moeda identificada. Diferenças monetárias indisponíveis. Confira se as moedas coincidem.');
    if(B && !B.perLot){
      const demo=r=>r===sample || r.trades.some(t=>t.symbol==='DEMO');
      if(demo(A) || demo(B)) warnings.push('Exemplo sintético em '+[demo(A)?'A':'',demo(B)?'B':''].filter(Boolean).join(' e ')+'.');
      if(A.start!==B.start) warnings.push('Depósitos iniciais diferentes. Compare também o retorno percentual.');
      if(A.period && B.period && A.period!==B.period) warnings.push('Tempos gráficos diferentes em A e B.');
    }
    if(B) {
      const b=sets[1],impact=$('impact');
      if(B.perLot) add(impact,'span','Simulação de '+exact.format(B.perLot)+' '+A.ccy+' extras por lote fechado em A. ');
      if(a.n && b.n && QR.comparable(A,B)){
        add(impact,'span','Diferença líquida (B − A)');
        add(impact,'strong',signed(b.net-a.net)+' '+A.ccy,tone(b.net-a.net));
      }
    }
    $('warning').textContent=warnings.join(' '); $('warning').hidden=!warnings.length;
    $('checks').textContent='A · Saldo inicial '+f(A.start)+'  /  final '+f(A.start+a.net)+'  ·  Comissão, swap e taxas '+signed(a.costs)+'  ·  Zeradas '+a.flat+
      (filters.some(Boolean)?'  ·  Curva recalculada com os filtros.':
      (A.dd===null?'':'  ·  DD de patrimônio no MT5 '+f(A.dd))+
      (Math.abs(A.diff)<=.005?'  ·  Total conferido com o arquivo.':''));
    chart(); groups(); table();
  }
  function caption(mode,key){
    if(mode==='month') return month(key);
    if(mode==='day') return ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][+key];
    if(mode==='side') return sides[key];
    return mode==='reason' && key==='OTHER' ? 'Outro' : key;
  }
  function compareTable(bins,mode){
    const table=add(bins,'table','');
    table.setAttribute('aria-label','Resultado líquido, operações e acerto por grupo');
    const top=add(add(table,'thead',''),'tr','');
    for(const name of ['Grupo','A','B','B − A']) add(top,'th',name);
    const body=add(table,'tbody','');
    for(const item of breakdown){
      const row=add(body,'tr','');
      add(row,'td',caption(mode,item.key));
      for(const g of [item.A,item.B]){
        const cell=add(row,'td',g?'':'—');
        if(g){
          add(cell,'b',signed(g.net),tone(g.net));
          add(cell,'small',g.n+' · '+pct(g.win));
        }
      }
      add(row,'td',item.delta===null?'—':signed(item.delta),tone(item.delta));
    }
  }
  function groups(){
    const mode=$('group').value,bins=$('bins');
    breakdown=QR.compareGroups(sets[0].rows,sets[1]?.rows,mode,QR.comparable(A,B));
    bins.replaceChildren();
    bins.classList.toggle('compareBins',!!B);
    $('groupTitle').textContent=B?'Resultado A × B':'Resultado de A';
    $('basis').textContent=({month:'Mês de encerramento',side:'Direção da posição',symbol:'Ativo negociado',
      reason:'Última saída',day:'Dia da entrada',hour:'Hora da entrada'})[mode]+
      (B?' · Líquido, operações e acerto':'');
    $('summary').disabled=!breakdown.length;
    if(!breakdown.length){ add(bins,'p','Sem operações nesta seleção.','sub'); return; }
    if(B){ compareTable(bins,mode); return; }
    const list=breakdown.map(item=>item.A);
    const top=add(bins,'div','','bin');
    for(const s of ['Grupo','Operações','Líquido','Acerto']) add(top,'span',s);
    top.firstChild.style.textAlign='left';top.children[1].style.textAlign='left';
    const max=list.reduce((m,g)=>Math.max(m,Math.abs(g.net)),1);
    for(const g of list){
      const row=add(bins,'div','','bin');
      add(row,'div',caption(mode,g.key));
      const box=add(row,'div','');box.style.cssText='display:grid;grid-template-columns:30px 1fr;align-items:center;gap:4px';
      add(box,'small',String(g.n));
      const bar=add(add(box,'i',''),'em','');
      bar.style.width=(50*Math.abs(g.net)/max)+'%';
      bar.style[g.net<0?'right':'left']='50%';
      bar.style.background=g.net<0?'#dc7767':colors[0];
      add(row,'b',signed(g.net),tone(g.net));add(row,'span',Math.round(g.win)+'%');
    }
  }
  function chart(){
    const svg=$('chart'),width=svg.clientWidth,height=svg.clientHeight;
    if(!width || !sets.length) return;
    const drawdown=metric==='drops';
    $('legend').classList.toggle('falling',drawdown);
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
      add($('legend'),'span',s.name+(s.r.perLot?' simulado':'')+' · '+s.n+' operações · '+s.r.ccy);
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
  function saveCSV(text,filename){
    const url=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download=filename;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  $('download').onclick=()=>saveCSV(QR.exportTrades(sets[0].rows),'QR_operacoes_A.csv');
  $('summary').onclick=()=>saveCSV(QR.exportGroups(breakdown,$('group').value,!!B),
    'QR_resumo_'+(B?.perLot?'AB_simulado':B?'AB':'A')+'_'+$('group').value+'.csv');
  $('group').onchange=groups;
  for(const k of ['month','symbol','side']) $(k).onchange=render;
  for(const id of ['bal','drop']) $(id).onclick=()=>{
    metric=id==='bal'?'curve':'drops';
    for(const key of ['bal','drop']){
      $(key).classList.toggle('active',id===key);
      $(key).setAttribute('aria-pressed',String(id===key));
    }
    chart();
  };
  document.ondragover=document.ondrop=e=>e.preventDefault();
  for(const name of ['A','B']){
    const input=$('load'+name),zone=$('zone'+name);
    input.onchange=()=>{
      const file=input.files[0];
      input.value='';
      return load(name,file);
    };
    zone.ondragover=e=>{e.preventDefault();zone.classList.toggle('drag',true);};
    zone.ondragleave=()=>zone.classList.toggle('drag',false);
    zone.ondrop=e=>{
      e.preventDefault();
      zone.ondragleave();
      if(e.dataTransfer.files.length!==1) return showError('Solte apenas um relatório por vez.');
      return load(name,e.dataTransfer.files[0]);
    };
  }
  $('simToggle').onclick=()=>showScenario($('simBox').hidden);
  $('cancelSim').onclick=()=>{showScenario(false);$('simToggle').focus();};
  $('cost').onkeydown=e=>{
    if(e.key==='Enter') $('simulate').click();
    if(e.key==='Escape') $('cancelSim').click();
  };
  $('simulate').onclick=()=>{
    let result;
    try { result=QR.costScenario(A,$('cost').value); }
    catch(e){ showError(e.message); return; }
    generation++;B=result;showScenario(false);configure();$('simToggle').focus();
  };
  $('reset').onclick=()=>{generation++;A=sample;B=null;showScenario(false);$('cost').value='6';$('group').value='month';$('bal').click();configure(true);};
  $('remove').onclick=()=>{generation++;B=null;showScenario(false);configure();};
  new ResizeObserver(chart).observe($('plot'));
  showScenario(false);
  configure(true);
})();
