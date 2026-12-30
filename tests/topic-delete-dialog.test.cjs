const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),test=require('node:test');
function setup(){
 const events={};
 let document;
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.className='';}
  append(...els){for(const e of els){e.parent=this;this.children.push(e);}}
  setAttribute(k,v){this.attrs[k]=v}
  focus(){document.activeElement=this}
  remove(){this.parent.children=this.parent.children.filter(e=>e!==this)}
  querySelector(tag){for(const e of this.children){if(e.tag===tag)return e;const nested=e.querySelector(tag);if(nested)return nested;}return null;}
  click(){this.onclick?.()}
 }
 document={body:new Element('body'),createElement:tag=>new Element(tag),addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]};
 const origin=new Element('button');origin.focus();
 const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/52-confirm-modal.js'),'utf8'),{window,document});
 const key=(key,shiftKey=false)=>events.keydown({key,shiftKey,preventDefault(){}});
 return {window,document,origin,key,events};
}
const options={title:'Delete this topic?',description:'Remove one topic.',details:[['Subject','Economy']],topicPreview:'Microeconomics\nfull topic <b>literal</b> '+('long '.repeat(500)),warning:'Tests stay.',accept:'Delete topic',danger:true};
test('danger dialog keeps full literal topic, accessible labels, cancel focus and keyboard navigation',async()=>{
 const x=setup(), result=x.window.mlConfirm(options), overlay=x.document.body.children[0], dialog=overlay.children[0], preview=dialog.children[3], actions=dialog.children.at(-1);
 const [cancel,accept]=actions.children;
 assert.match(dialog.className,/ml-confirm--danger/);assert.equal(dialog.attrs['aria-modal'],'true');
 assert.equal(preview.children[1].textContent,options.topicPreview);assert.equal(preview.attrs['aria-label'],'Topic and subtopics');
 assert.equal(x.document.activeElement,cancel);assert.equal(accept.textContent,'Delete topic');assert.equal(accept.className,'danger');
 accept.focus();x.key('Tab');assert.equal(x.document.activeElement,preview);x.key('Tab',true);assert.equal(x.document.activeElement,accept);
 x.key('Escape');assert.equal(await result,false);assert.equal(x.document.activeElement,x.origin);assert.equal(x.document.body.children.length,0);assert.equal(x.events.keydown,undefined);
});
test('confirm explicitly approves, close helper cancels, existing non-danger prompts keep default style',async()=>{
 const x=setup();let result=x.window.mlConfirm(options);x.document.body.children[0].children[0].children.at(-1).children[1].click();assert.equal(await result,true);
 result=x.window.mlConfirm({title:'Submit test?',accept:'Submit test'});assert.equal(x.document.body.children[0].children[0].className,'ml-confirm');x.window.mlCloseConfirm();assert.equal(await result,false);
});
