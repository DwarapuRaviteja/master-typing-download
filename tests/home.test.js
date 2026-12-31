import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import {config} from "../config.js";
const source=(await readFile(new URL("../home.js",import.meta.url),"utf8")).replace(/^import .*;\n/gm,"");
function mockNode(id=""){
  const classes=new Set();
  return {id,textContent:"",value:"",dataset:{},attributes:{},handlers:{},children:[],style:{},className:"",classList:{add(c){classes.add(c)},remove(c){classes.delete(c)},contains(c){return classes.has(c)},toggle(c,on){if(on===undefined)on=!classes.has(c);on?classes.add(c):classes.delete(c);return on}},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,v){this.handlers[k]=v},focus(){this.focused=true;},closest(){return null;}};
}
test("mini typing demo updates progress and accuracy, reset works, and learning tabs change content",()=>{
 const els=new Map(), get=id=>{if(!els.has(id))els.set(id,mockNode(id));return els.get(id)};
 const tabs=["learn","practice","analyze","master"].map(name=>{const n=mockNode("tab-"+name);n.dataset.tab=name;return n});
 const links=[mockNode()];links[0].dataset.link="webAppUrl";
 const doc={getElementById:get,createElement:tag=>mockNode(tag),createDocumentFragment:()=>mockNode(),createTextNode:txt=>txt,querySelectorAll:q=>q==="[data-link]"?links:tabs,querySelector:q=>get(q),addEventListener(){}};
 let now=1000;
 vm.runInNewContext(source,{document:doc,config,performance:{now:()=>now}});
 assert.equal(links[0].href,config.webAppUrl);
 const demo=get("demo-input");demo.handlers.beforeinput();now=5000;demo.value="Progress";demo.handlers.input();
 assert.equal(get("demo-accuracy").children[0],"100");
 assert.equal(get("demo-progress").children[0],"17");
 demo.value="Xrogress";demo.handlers.input();
 assert.equal(get("demo-accuracy").children[0],"88");
 get("demo-reset").handlers.click();assert.equal(demo.value,"");assert.equal(get("demo-progress").children[0],"0");
 tabs[2].handlers.click();assert.equal(tabs[2].attributes["aria-selected"],"true");assert.match(get("journey-content").innerHTML,/weak spots/);
 tabs[2].handlers.keydown({key:"ArrowDown",preventDefault(){}});
 assert.equal(tabs[3].attributes["aria-selected"],"true");
 assert.equal(tabs[3].focused,true);
});
