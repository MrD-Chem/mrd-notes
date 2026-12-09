/* Event smoke tests, without a browser. Run from mrd-notes:
   osascript -l JavaScript survival-guide/unit-6-predicting-products/ui-tests.js
   A small DOM stand-in exercises this unit's actual handlers. It does not test layout. */
function run() {
  ObjC.import('Foundation');
  function read(path) {return ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(path,$.NSUTF8StringEncoding,null));}
  var base = 'survival-guide/unit-6-predicting-products/';
  var html = read(base+'index.html'), script = read(base+'unit.js'), engine = read('survival-guide/assets/chem.js');
  var assertions = 0;
  function assert(ok, name) {if (!ok) throw new Error('FAIL: '+name); assertions++;}
  function Node(tag, attrs) {
    this.tagName=tag.toUpperCase(); this.attrs=attrs || {}; this.children=[]; this.events={}; this.value=this.attrs.value || ''; this.textContent=''; this.innerHTML=''; this.hidden=Object.prototype.hasOwnProperty.call(this.attrs,'hidden'); this.className=this.attrs.class || '';
    var self=this;
    this.classList={add:function (c) {self.className+=' '+c;}};
  }
  Node.prototype.appendChild=function (node) {
    this.children.push(node); node.parentNode=this;
    if (this.tagName==='SELECT' && this.children.length===1) this.value=node.value;
    return node;
  };
  Node.prototype.replaceChildren=function () {this.children=[];this.innerHTML='';this.textContent='';};
  Node.prototype.setAttribute=function (key,val) {this.attrs[key]=String(val);};
  Node.prototype.getAttribute=function (key) {return this.attrs[key] || null;};
  Node.prototype.removeAttribute=function (key) {delete this.attrs[key];};
  Node.prototype.addEventListener=function (event,handler) {(this.events[event] || (this.events[event]=[])).push(handler);};
  Node.prototype.fire=function (event) {(this.events[event] || []).forEach(function (handler) {handler({preventDefault:function () {}});});};
  Node.prototype.focus=function () {this.focused=true;};
  Node.prototype.cloneNode=function () {var n=new Node(this.tagName,Object.assign({},this.attrs)); n.className=this.className;return n;};
  Node.prototype.querySelectorAll=function (selector) {
    var found=[];
    function visit(node) {node.children.forEach(function (child) {
      if ((selector==='button' && child.tagName==='BUTTON') || (selector==='input' && child.tagName==='INPUT') || (selector==='.msg' && child.className.split(' ').indexOf('msg')>=0) || (selector==='form.u6-equation-check' && child.tagName==='FORM' && child.className.split(' ').indexOf('u6-equation-check')>=0)) found.push(child);
      visit(child);
    });}
    visit(this);return found;
  };
  Node.prototype.querySelector=function (selector) {return this.querySelectorAll(selector)[0] || null;};
  var doc=new Node('document'), ids={}, stack=[doc], match;
  var tags=/<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  while ((match=tags.exec(html))) {
    var tag=match[2].toLowerCase();
    if (match[1]) {if (stack.length>1) stack.pop(); continue;}
    var attrs={}, am, attr=/([\w-]+)(?:="([^"]*)")?/g;
    while ((am=attr.exec(match[3]))) attrs[am[1]]=am[2] == null ? '' : am[2].replace(/&gt;/g,'>').replace(/&amp;/g,'&');
    var n=new Node(tag,attrs);stack[stack.length-1].appendChild(n);if(attrs.id)ids[attrs.id]=n;
    if (['meta','link','img','input','br','hr','source','wbr'].indexOf(tag)<0) stack.push(n);
  }
  doc.getElementById=function (id) {return ids[id] || null;};
  var environment=new Function(engine+'\nreturn this.Chem;')();
  var win={Chem:environment,Guide:{h:function (tag,attrs) {
    var n=new Node(tag,attrs);
    Object.keys(attrs).forEach(function (key) {
      if(key==='on') Object.keys(attrs.on).forEach(function (event) {n.addEventListener(event,attrs.on[event]);});
      else if(key==='text') n.textContent=attrs[key];
    });return n;
  }}};
  // Real unit code receives the stand-in; no browser or server is opened.
  new Function('window','document',script)(win,doc);
  assert(ids['u6-predict-select'].children.length===34,'34 options initialized');
  assert(ids['u6-ident-buttons'].children.length===5,'Five type buttons initialized');
  var select=ids['u6-ident-select'];
  select.children.forEach(function (option) {
    select.value=option.value;select.fire('change');
    var item=win.U6.cases[Number(option.value)];
    ids['u6-ident-buttons'].children[item.type].fire('click');
    assert(ids['u6-ident-out'].textContent.indexOf('✓')===0,'Identifier feedback '+option.value);
    assert(ids['u6-ident-diagram'].children.length===1,'Pattern revealed '+option.value);
  });
  win.U6.cases.forEach(function (item) {
    ids['u6-predict-select'].value=String(item.id);ids['u6-predict-select'].fire('change');
    ids['u6-predict-form'].fire('submit');
    assert(ids['u6-predict-out'].innerHTML.indexOf('Step 1 of 3')>=0,'Predictor first step '+item.id);
    ids['u6-next'].fire('click');
    assert(ids['u6-predict-out'].innerHTML.indexOf('Step 2 of 3')>=0,'Predictor second step '+item.id);
    ids['u6-next'].fire('click');
    assert(ids['u6-predict-out'].innerHTML.indexOf('Step 3 of 3')>=0 && ids['u6-next'].hidden,'Predictor final step '+item.id);
    ids['u6-reset'].fire('click');
    assert(!ids['u6-next'].hidden,'Predictor reset '+item.id);
  });
  ids['u6-reactants'].value='Xx';ids['u6-reactants'].fire('input');ids['u6-predict-form'].fire('submit');
  assert(ids['u6-predict-out'].innerHTML.indexOf('tool-error')>=0 && ids['u6-next'].hidden,'Invalid predictor input');
  ['metal','halogen'].forEach(function (mode) {
    ids['u6-series-mode'].value=mode;ids['u6-series-mode'].fire('change');
    assert(ids['u6-ladder'].children.length===(mode==='metal'?25:4),'Full activity ladder '+mode);
    ids['u6-lone'].children.forEach(function (lone) {
      ids['u6-compound'].children.forEach(function (compound) {
        ids['u6-lone'].value=lone.value;ids['u6-compound'].value=compound.value;ids['u6-activity-form'].fire('submit');
        assert(ids['u6-activity-out'].innerHTML.length+ids['u6-activity-out'].textContent.length>0,'Activity result '+lone.value+' '+compound.value);
      });
    });
  });
  ['words','formula'].forEach(function (direction) {
    ids['u6-word-direction'].value=direction;ids['u6-word-direction'].fire('change');
    ids['u6-word-select'].children.forEach(function (option) {
      ids['u6-word-select'].value=option.value;ids['u6-word-select'].fire('change');
      var result=win.U6.predict(win.U6.cases[Number(option.value)]);
      ids['u6-word-answer'].value=direction==='words'?win.U6.wordEquation(result):result.equation;
      ids['u6-word-form'].fire('submit');
      assert(ids['u6-word-out'].textContent.indexOf('✓')===0,'Word check '+direction+' '+option.value);
      ids['u6-word-answer'].value='incorrect';ids['u6-word-form'].fire('submit');
      assert(ids['u6-word-out'].textContent.indexOf('Not yet')===0,'Word incorrect feedback');
      ids['u6-word-reveal'].fire('click');assert(ids['u6-word-out'].textContent.length>0,'Word answer reveal');
    });
  });
  doc.querySelectorAll('form.u6-equation-check').forEach(function (form) {
    form.querySelector('input').value=form.getAttribute('data-equation');form.fire('submit');
    assert(form.querySelector('.msg').textContent.indexOf('✓')===0,'Practice equation handler');
    form.querySelector('input').value='bad';form.fire('submit');assert(form.querySelector('.msg').textContent.indexOf('Not yet')===0,'Practice incorrect handler');
  });
  new Function('window','document',script)(win,{getElementById:function () {return null;},querySelectorAll:function () {return [];}});
  assert(true,'Missing elements guarded');
  return 'PASS: all four tools initialized; selections, correct/incorrect answers, three-step flow, reset, validation, and missing-element guards; '+assertions+' assertions. Layout requires browser review.';
}
