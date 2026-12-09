#!/usr/bin/env python3
"""Offline Unit 1 checks. Run: python3 survival-guide/unit-1-matter/verify.py
Uses macOS JavaScript for Automation; never starts a server or browser.
The DOM model checks event logic, not browser layout or accessibility rendering.
"""
from pathlib import Path
from html.parser import HTMLParser
import json
import re
import subprocess

HERE = Path(__file__).resolve().parent
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tree = {'tag': 'document', 'attrs': {}, 'children': []}
        self.stack = [self.tree]
        self.nodes = []
    def handle_starttag(self, tag, attrs):
        node = {'tag': tag, 'attrs': dict(attrs), 'children': []}
        self.stack[-1]['children'].append(node)
        self.nodes.append(node)
        if tag not in VOID:
            self.stack.append(node)
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)
    def handle_endtag(self, tag):
        assert self.stack[-1]['tag'] == tag, f'Misnested closing tag: {tag}'
        self.stack.pop()
    def handle_data(self, data):
        self.stack[-1]['children'].append(data)

page = Page()
html = (HERE / 'index.html').read_text()
page.feed(html)
assert len(page.stack) == 1, 'Unclosed elements'
ids = [n['attrs']['id'] for n in page.nodes if 'id' in n['attrs']]
assert len(ids) == len(set(ids)), 'Duplicate IDs'
assert 'TEMPLATE' not in html
for n in page.nodes:
    a = n['attrs']
    assert 'style' not in a and not any(k.startswith('on') for k in a), 'CSP-unsafe attributes'
    if n['tag'] == 'script':
        assert a.get('src') and not any(str(c).strip() for c in n['children']), 'Inline script'
    if n['tag'] == 'svg':
        assert a.get('role') == 'img' and a.get('aria-label'), 'Missing SVG alternative'
    if n['tag'] == 'label' and 'for' in a:
        assert a['for'] in ids, 'Broken label'
    if n['tag'] == 'a' and a.get('href', '').startswith('#'):
        assert a['href'][1:] in ids, 'Broken fragment link'
    if n['tag'] in ('script', 'link', 'img'):
        link = a.get('src', a.get('href', ''))
        assert not re.match(r'https?://', link), 'External resource'
        assert (HERE / link.split('?')[0]).exists(), f'Missing resource: {link}'
assert all(x in ids for x in ('key-ideas', 'how-to', 'try-it', 'practice', 'mistakes', 'targets'))
problems = [n for n in page.nodes if 'problem' in n['attrs'].get('class', '').split()]
assert len(problems) == 12
assert html.count('class="reveal"') == 12
assert html.count('data-steps') == 11
assert html.count('data-store="unit-1"') == 1
print('Static HTML: valid nesting; unique IDs; local assets; labels; SVG alternatives; CSP; 6 sections; 12 practice problems; 11 worked examples.')

# A deliberately small DOM model. Actual Guide and Unit 1 code run against it.
harness = r'''
var failures = [], checks = 0, animations = 0, reducedMotion = true, lastScroll = null;
function assert(name, condition) { checks++; if (!condition) failures.push(name); }
function close(name, a, b) { assert(name + ' (' + a + ' vs ' + b + ')', window.Chem.close(a, b, 1e-10)); }
function Element(tag, attrs) {
  this.tagName = tag.toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null;
  this.events = {}; this.dataset = {}; this._text = ''; this._html = ''; this._value = undefined; this.disabled = false; this.hidden = false;
  var self = this;
  this.classList = { contains: function(c) { return self.className.split(/\s+/).indexOf(c) >= 0; }, add: function(c) { if (!this.contains(c)) self.className = (self.className + ' ' + c).trim(); }, remove: function(c) { self.className = self.className.split(/\s+/).filter(function(x) { return x !== c; }).join(' '); }, toggle: function(c, force) { var yes = force == null ? !this.contains(c) : force; if (yes) this.add(c); else this.remove(c); } };
  Object.keys(attrs || {}).forEach(function(k) { self.setAttribute(k, attrs[k] == null ? '' : attrs[k]); });
}
Object.defineProperties(Element.prototype, {
  id: { get: function() { return this.attrs.id || ''; }, set: function(v) { this.attrs.id = v; } },
  className: { get: function() { return this.attrs['class'] || ''; }, set: function(v) { this.attrs['class'] = v; } },
  textContent: { get: function() { return this._text + this.children.map(function(x) { return x.textContent; }).join(''); }, set: function(v) { this._text = String(v); this._html = ''; this.children = []; } },
  innerHTML: { get: function() { return this._html; }, set: function(v) { this._html = String(v); this._text = ''; this.children = []; } },
  value: { get: function() { if (this._value !== undefined) return this._value; if (this.tagName === 'TEXTAREA') return this.textContent; if (this.tagName === 'SELECT') { var opts = this.querySelectorAll('option'); var chosen = opts.filter(function(o) { return o.getAttribute('selected') != null; })[0] || opts[0]; return chosen ? chosen.value : ''; } return this.attrs.value || ''; }, set: function(v) { this._value = String(v); } },
  firstChild: { get: function() { return this.children[0] || null; } },
  nextSibling: { get: function() { if (!this.parentNode) return null; return this.parentNode.children[this.parentNode.children.indexOf(this) + 1] || null; } }
});
Element.prototype.setAttribute = function(k, v) { this.attrs[k] = String(v); if(k.indexOf('data-') === 0) this.dataset[k.slice(5).replace(/-([a-z])/g,function(_,c){return c.toUpperCase();})] = String(v); if(k === 'hidden') this.hidden = true; };
Element.prototype.getAttribute = function(k) { return Object.prototype.hasOwnProperty.call(this.attrs,k) ? this.attrs[k] : null; };
Element.prototype.appendChild = function(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; };
Element.prototype.insertBefore = function(c, next) { if (!next) return this.appendChild(c); if(c.parentNode) c.remove(); c.parentNode = this; this.children.splice(this.children.indexOf(next),0,c); return c; };
Element.prototype.remove = function() { if(this.parentNode) { var p = this.parentNode; p.children.splice(p.children.indexOf(this),1); this.parentNode = null; } };
Element.prototype.replaceChildren = function() { this.children = []; this._text = ''; this._html = ''; };
Element.prototype.addEventListener = function(type, fn) { (this.events[type] || (this.events[type] = [])).push(fn); };
Element.prototype.focus = function() {};
Element.prototype.scrollIntoView = function(options) { lastScroll = options; };
Element.prototype.animate = function() { animations++; return { cancel: function() {} }; };
Element.prototype.querySelectorAll = function(selector) {
  var found = [], selectors = selector.split(',').map(function(x) { return x.trim(); });
  function simple(el,s) {
    if(el.tagName === '#TEXT') return false;
    var tag = /^([a-zA-Z]+)/.exec(s), cls = /\.([\w-]+)/.exec(s), attr = /\[([\w-]+)(?:=["']?([^\]"']+)["']?)?\]/.exec(s);
    return (!tag || el.tagName.toLowerCase() === tag[1].toLowerCase()) && (!cls || el.classList.contains(cls[1])) && (!attr || (attr[2] === undefined ? el.getAttribute(attr[1]) !== null : el.getAttribute(attr[1]) === attr[2]));
  }
  function matches(el,s) { if(s === '[data-steps] li') { var ancestor = el.parentNode; while(ancestor) { if(ancestor.getAttribute('data-steps') !== null) return el.tagName === 'LI'; ancestor = ancestor.parentNode; } return false; } var bits = s.split('>'); return simple(el,bits[bits.length-1].trim()) && (bits.length === 1 || (el.parentNode && simple(el.parentNode,bits[0].trim()))); }
  function walk(el) { el.children.forEach(function(c) { if(selectors.some(function(s) { return matches(c,s); })) found.push(c); walk(c); }); }
  walk(this); return found;
};
Element.prototype.querySelector = function(s) { return this.querySelectorAll(s)[0] || null; };
function build(n) { if(typeof n === 'string') { var t = new Element('#text'); t.textContent = n; return t; } var el = new Element(n.tag,n.attrs); n.children.forEach(function(c) { el.appendChild(build(c)); }); return el; }
var document = build(TREE), readyCallbacks = [];
document.readyState = 'loading'; document.body = document.querySelector('body');
document.createElement = function(tag) { return new Element(tag); };
document.createElementNS = function(ns,tag) { return new Element(tag); };
document.createTextNode = function(t) { return build(String(t)); };
document.getElementById = function(id) { return document.querySelectorAll('[id]').filter(function(e) {return e.id === id;})[0] || null; };
document.addEventListener = function(type,fn) { if(type === 'DOMContentLoaded') readyCallbacks.push(fn); };
var window = { setTimeout: function(fn) { fn(); }, matchMedia: function() {return {matches:reducedMotion};}, localStorage: {getItem: function() {throw Error('Storage blocked');}, setItem: function() {throw Error('Storage blocked');} } };
function el(id) { return document.getElementById('u1-' + id); }
function trigger(node,type) { (node.events[type] || []).forEach(function(fn) { fn({preventDefault:function(){},key:'Enter'}); }); }
function fire(id,type) { trigger(el(id),type || 'click'); }
function value(id,v) { el(id).value = v; }
function contains(id,s) { return el(id).innerHTML.indexOf(s) >= 0; }
'''
tests = r'''
readyCallbacks.forEach(function(fn){ fn(); });
assert('all eight local tools initialize, shared sorts are ninth tool', !!el('density-out').innerHTML && !!el('column-out').innerHTML && !!el('graph-out').innerHTML && !!el('particle-out').innerHTML && !!el('flow-out').innerHTML && !!el('metric-out').innerHTML && !!el('sci-out').innerHTML && !!el('accuracy-out').innerHTML);
var U = window.Unit1, C = window.Chem;
var firstStep = document.querySelector('[data-steps] li'); firstStep.scrollIntoView({behavior:'smooth',block:'nearest'}); assert('Shared reveal respects reduced motion locally',lastScroll.behavior === 'instant');
// All displayed worked-example and numeric practice answers, independently recomputed.
[[96/(2*3*4),4], [.850*18,15.3], [54/2.7,20], [41.7-25.5,16.2], [C.round(43.6/16.2,3),2.69], [38/5,7.60], [C.round(Math.abs(7.87-7.6)/7.87*100,3),3.43], [.000482,4.82e-4], [3.26e4,32600], [3.45*1000,3450], [C.round(12*2.54,3),30.5], [C.round(45*1609.344/3600,3),20.1], [57.6/18,3.2], [.88*35,30.8], [63/8.4,7.5], [39/(33-18),2.6], [245/1000,.245], [54*1609.344/3600,24.14016], [Math.abs(50-61)/50*100,22], [Math.abs(2.5-2.3)/2.5*100,8], [4/2,2], [8/4,2], [6.77e-6,.00000677], [7.34e-5,.0000734]].forEach(function(p,i){close('Worked/practice calculation '+i,p[0],p[1]);});
var numericAnswers = [3.2,30.8,7.5,2.6,.245,24.14016,8];
document.querySelectorAll('form.check').forEach(function(form,i) {
  close('Practice answer attribute '+i,Number(form.dataset.answer),numericAnswers[i]);
  var input = form.querySelector('input'); input.value = String(numericAnswers[i]); trigger(form,'submit');
  assert('Practice correct accepted '+i, input.getAttribute('aria-invalid') === 'false');
  input.value = '0'; trigger(form,'submit'); assert('Practice wrong rejected '+i,input.getAttribute('aria-invalid') === 'true');
});
document.querySelectorAll('ul.sort').forEach(function(list,i) { list.children.forEach(function(li,j) {
  var choices = list.dataset.choices.split(','), buttons = li.querySelectorAll('button');
  trigger(buttons[choices.indexOf(li.dataset.answer)],'click'); assert('Sort '+i+':'+j,li.classList.contains('is-good'));
}); });
document.querySelectorAll('.mcq').forEach(function(box,i) {
  var buttons = box.querySelectorAll('.mcq-opt'); trigger(buttons[Number(box.dataset.correct)-1],'click');
  assert('MCQ correct '+i, buttons[Number(box.dataset.correct)-1].classList.contains('is-good'));
});
document.querySelectorAll('[data-steps]').forEach(function(box,i) {
  var items = box.querySelectorAll('ol > li'), buttons = box.querySelectorAll('button');
  assert('First step visible '+i,!items[0].hidden && items[1].hidden);
  trigger(buttons[1],'click'); assert('All steps visible '+i,items.every(function(item){return !item.hidden;}));
  trigger(buttons[2],'click'); assert('Steps reset '+i,items[1].hidden);
});
var target = document.querySelector('ul.targets').querySelector('input'); target.checked = true; trigger(target,'change'); assert('Blocked storage does not throw',true);
close('Density helper',U.density('D',54,20,0).value,2.7);
['D','m','V','displacement'].forEach(function(mode){ value('find',mode); fire('find','change'); assert('Density mode '+mode,!el('density-out').classList.contains('is-error')); });
value('initial','30'); value('final','20'); fire('density-form','submit'); assert('Backwards displacement rejected',el('density-out').classList.contains('is-error'));
value('initial','20'); value('final','20'); fire('density-form','submit'); assert('Zero displacement rejected',el('density-out').classList.contains('is-error'));
value('find','D'); value('m','0'); fire('find','change'); assert('Zero mass rejected',el('density-out').classList.contains('is-error'));
value('m','NaN'); fire('density-form','submit'); assert('NaN mass rejected',el('density-out').classList.contains('is-error'));
value('m','54'); value('v','20'); fire('density-form','submit'); assert('Recovery after invalid density',contains('density-out','2.70'));
assert('All ten density layers',U.layers.length === 10);
U.layers.forEach(function(layer,i) {
 assert('Equal density neutral '+i,U.settle(layer[1]).kind === 'equal' && U.settle(layer[1]).index === i);
 value('object-density',layer[1]); fire('column-form','submit'); assert('Column equality text '+i,contains('column-out','neutrally buoyant'));
 if(i>0) {var mid=(U.layers[i-1][1]+layer[1])/2; assert('Boundary '+i,U.settle(mid).kind === 'between' && U.settle(mid).index===i);}
});
assert('Top floating',U.settle(.5).kind === 'top'); assert('Bottom sinking',U.settle(9).kind === 'bottom');
assert('Ice neutral in vegetable oil',U.settle(.92).index === 3);
assert('Practice bead boundary',U.settle(1.2).index === 7);
assert('Reduced motion no animation',animations === 0);
reducedMotion = false; value('object-density','1.08'); fire('column-form','submit'); assert('Finite animation available',animations === 1);
value('object-density','-1'); fire('column-form','submit'); assert('Negative object rejected',el('column-out').classList.contains('is-error'));
close('Known graph slope',U.graphFit([[0,0],[1,2],[2,4]]),2);
close('Default graph fit',U.graphFit([[0,0],[1,7.5],[2,15.3],[3,22.7],[4,30.5],[5,38]]),418.2/55);
value('points','0,0\n1,2\n2,4'); value('comparison','3'); fire('graph-form','submit'); assert('Graph comparison denser',contains('graph-out','comparison line is steeper'));
value('comparison','2'); fire('graph-form','submit'); assert('Equal slopes',contains('graph-out','same slope'));
value('comparison','1'); fire('graph-form','submit'); assert('Sample denser',contains('graph-out','sample line is steeper'));
['0,0\n0,3','1,2\n-1,4','1,2,3\n2,4','abc','1,2\n2,Infinity','1,0\n2,0'].forEach(function(text) {value('points',text);fire('graph-form','submit');assert('Graph invalid '+text,el('graph-out').classList.contains('is-error'));});
fire('graph-reset'); assert('Graph reset',!el('graph-out').classList.contains('is-error'));
var seen = {};
for(var pic=0;pic<10;pic++) {
 var right=0;
 for(var pick=0;pick<5;pick++) {value('particle-answer',pick);fire('particle-check');if(!el('particle-out').classList.contains('is-error')) {right++;seen[pick]=true;}}
 assert('One correct particle category '+pic,right===1);
 assert('Particle SVG text alternative',el('particle-svg').getAttribute('aria-label').indexOf('Picture description:')===0);
 fire('particle-new');
}
assert('All five particle categories generated',Object.keys(seen).length===5);
var flowPaths=[[false,false],[false,true],[true,true],[true,true],[true,false],[true,false],[false,true],[false,false],[true,true],[true,false]];
flowPaths.forEach(function(path,i) {
 value('substance',i); fire('substance','change'); fire(path[0]?'flow-no':'flow-yes'); assert('Wrong flow branch stays',el('flow-out').classList.contains('is-error'));
 fire(path[0]?'flow-yes':'flow-no');fire(path[1]?'flow-yes':'flow-no');assert('Flow finishes '+i,el('flow-yes').disabled && el('flow-question').textContent.indexOf('Path complete:')===0);
});
for(var from=0;from<7;from++)for(var to=0;to<7;to++) {
 value('metric-number','3.45');value('from',from);value('to',to);fire('from','change');
 for(var step=0;step<Math.abs(to-from);step++)fire('metric-next');
 close('Metric route '+from+'-'+to,U.convertMetric(3.45,from,to),3.45*Math.pow(10,(3-from)-(3-to)));
 assert('Metric finishes '+from+'-'+to,el('metric-next').disabled && contains('metric-out','Done:'));
}
value('metric-number','');fire('metric-number','input');assert('Metric invalid disables step',el('metric-next').disabled && el('metric-out').classList.contains('is-error'));
[0,.00000677,32600,-.00482,1,9.9,10,1e-12,1e12].forEach(function(n) {
 var normalized=U.normalized(n); close('Scientific reconstruction '+n,normalized.coefficient*Math.pow(10,normalized.exponent),n);
 close('Standard expansion '+n,C.readNumber(U.decimal(n)),n);
 ['toSci','toStandard'].forEach(function(mode){value('sci-mode',mode);value('sci-input',String(n));fire('sci-form','submit');assert('Scientific valid '+mode+' '+n,!el('sci-out').classList.contains('is-error'));});
});
['abc','1e999','1e-20','<img src=x>'].forEach(function(n){value('sci-input',n);fire('sci-form','submit');assert('Scientific rejected '+n,el('sci-out').classList.contains('is-error'));});
assert('Four dartboards',el('dartboards').children.length===4);
for(var q=0;q<4;q++) {
 var buttons=el('accuracy-options').children;trigger(buttons[U.accuracySets[q].answer],'click');
 assert('Accuracy answer '+q,!el('accuracy-out').classList.contains('is-error'));
 if(q===0 || q===2)assert('Zero mean error exactly '+q,contains('accuracy-out','0%'));
 fire('accuracy-next');
}
close('Percent error helper',U.percentError(2.5,2.3),8);
// Re-run with each expected element individually absent: every DOM guard must hold.
var originalGet=document.getElementById, expectedIds=Object.keys(document.querySelectorAll('[id]').reduce(function(a,n){if(n.id.indexOf('u1-')===0)a[n.id]=true;return a;},{}));
document.readyState='complete';
expectedIds.forEach(function(missing){
 document.getElementById=function(id){return id===missing?null:originalGet(id);};
 try { Function('window','document',UNIT_SOURCE)(window,document); assert('Missing-element guard '+missing,true); } catch(err) {assert('Missing-element guard '+missing+': '+err.message,false);}
});
document.getElementById=function(){return null;};
try {Function('window','document',UNIT_SOURCE)(window,document);assert('All elements absent safe',true);} catch(err){assert('All elements absent safe',false);}
if(failures.length)throw Error(failures.join('\n'));
'PASS: '+checks+' runtime, arithmetic, interaction, shared-widget and missing-element checks (DOM model; no browser).';
'''
chem = (HERE.parent / 'assets/chem.js').read_text()
guide = (HERE.parent / 'assets/guide.js').read_text()
unit = (HERE / 'unit.js').read_text()
syntax = subprocess.run(['osascript', '-l', 'JavaScript', '-e', 'Function(' + json.dumps(unit) + '); "Unit 1 syntax OK"'], text=True, capture_output=True)
print(syntax.stdout.strip())
assert syntax.returncode == 0, syntax.stderr
program = 'var TREE=' + json.dumps(page.tree) + ';var UNIT_SOURCE=' + json.dumps(unit) + ';\n' + harness + '\n' + chem + '\n' + guide + '\n' + unit + '\n' + tests
result = subprocess.run(['osascript', '-l', 'JavaScript'], input=program, text=True, capture_output=True)
print(result.stdout.strip())
if result.returncode:
    raise SystemExit(result.stderr)
