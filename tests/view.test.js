// SPDX-License-Identifier: MIT
// DOM contract smoke tests. No browser or network required.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../QuantRegime.html','utf8');
class Element {
  constructor(name='',v=''){
    this.value=v;this.name=name;this.children=[];this._text='';
    this.classList={toggle:()=>{}};this.style={};this.clientWidth=600;this.clientHeight=260;
  }
  get firstChild(){return this.children[0];}
  get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
  set textContent(x){this.children=[];this._text=String(x);}
  append(x){this.children.push(x);}
  add(x){this.append(x);}
  replaceChildren(...x){this.children=x;}
  setAttribute(k,v){this[k]=v;}
  click(){this.onclick?.();}
}
function setup(){
  const map={};
  for(const m of html.matchAll(/ id="([^"]+)"/g))map[m[1]]=new Element(m[1]);
  const parts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  map.synthetic.textContent=parts[1][1];map.group.value='month';
  const document={getElementById:k=>map[k],createElement:k=>new Element(k),createElementNS:(_,k)=>new Element(k)};
  vm.runInNewContext(parts[0][1]+parts[2][1],{document,Intl,TextDecoder,Option:Element,
    ResizeObserver:class { observe(){} }});
  return map;
}
function file(text){
  const b=Buffer.from(text);
  return {size:b.length,arrayBuffer:async()=>b};
}
test('viewer starts with example, filters, pages and switches metrics',()=>{
  const w=setup();
  assert.equal(w.cards.children.length,5);assert.equal(w.trades.children.length,12);
  assert.match(w.cards.textContent,/1\.344,40/);
  w.next.click();assert.match(w.page.textContent,/13–24/);
  w.side.value='BUY';w.side.onchange();assert.equal(w.prev.disabled,true);
  assert(!w.trades.textContent.includes('Venda'));
  w.drop.click();assert.equal(w.chartName.textContent,'Queda desde o pico');
  w.group.value='hour'; w.group.onchange();assert.match(w.bins.textContent,/h/);
  w.reset.click();assert.equal(w.side.value,'');assert.equal(w.comparison.hidden,true);
});
test('viewer compares, refuses bad files and removes the comparison',async()=>{
  const w=setup();
  w.loadB.files=[file(w.synthetic.textContent)];await w.loadB.onchange();
  assert.equal(w.comparison.hidden,false);assert.equal(w.runs.children.length,2);
  w.loadA.files=[file('bad data')];await w.loadA.onchange();
  assert(!w.error.hidden);assert.equal(w.comparison.hidden,false);
  w.remove.click();assert(w.comparison.hidden);
  w.loadA.files=[file(w.synthetic.textContent)];await w.loadA.onchange();
  assert(w.error.hidden); assert(w.info.textContent.includes('SINTÉTICOS'));
  w.loadB.files=[file(w.synthetic.textContent.replace('USD','EUR'))];await w.loadB.onchange();
  assert(w.error.textContent.includes('Moedas'));
});
