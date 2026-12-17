(() => {
  'use strict';
  if(window.CloudWiseI18n)return;
  const key='cloudwiseLanguage';
  const names={en:'English',hi:'हिन्दी',es:'Español',fr:'Français',de:'Deutsch'};
  const allowed=code=>Object.hasOwn(names,code);
  const saved=()=>{try{return localStorage.getItem(key)}catch{return null}};
  let lang='en',dictionary=new Map(),revision=0,selector,trigger;
  const cache=new Map(), originals=new WeakMap();
  const attributes=['title','aria-label','placeholder','alt','aria-description','aria-valuetext'];
  const ignore='script,style,noscript,textarea,code,pre,[translate="no"],[contenteditable="true"],.language-selector,#claroPage,#topUserName,#welcomeUserName,#billName,#billCompany,#selectedAdminName,#selectedAdminEmail,#accountRows strong,#accountRows small:first-of-type,#systemDataContent td:first-child,#systemDataContent td:nth-child(2)';
  const clean=x=>x.trim().replace(/\s+/g,' ');
  const lookup=x=>dictionary.get(clean(x).toLowerCase());
  function translate(text){
    if(!text||lang==='en')return text;
    const value=clean(text);
    const exact=lookup(value);
    if(exact)return text.replace(/\S[\s\S]*\S|\S/,()=>exact);
    const admin=value.match(/^Contact one of the 4 main admins (\(.+\)) to reset your admin password\.$/);
    if(admin)return lookup('Contact one of the 4 main admins to reset your admin password.')+' '+admin[1];
    const parts=value.split(', ');
    if(parts.length>1 && parts.every(x=>lookup(x)))return parts.map(lookup).join(', ');
    const duration=value.match(/^(\d+) month\(s\)$/);
    if(duration)return duration[1]+' '+lookup(duration[1]==='1'?'month':'Months');
    const consoleName=value.match(/^(?:Access|Open) (.+?)(?: Direct)? Console$/);
    if(consoleName)return lookup('Open console')+' · '+consoleName[1];
    const capacity=value.match(/^Your workspace is provisioned with (.+?) GB storage across a (.+?) (months?|years?) term\.$/i);
    if(capacity)return lookup('Storage')+' '+capacity[1]+' GB · '+lookup('Duration')+' '+capacity[2]+' '+lookup(capacity[3]);
    const limit=value.match(/^You can migrate up to (.+) GB\.$/);
    if(limit)return ({hi:'अधिकतम माइग्रेशन',es:'Máximo a migrar',fr:'Volume maximal',de:'Maximales Volumen'})[lang]+' '+limit[1]+' GB';
    const result=value.match(/^(\S+@\S+) (blocked|unblocked\. Sign-in is available again)\.$/);
    if(result)return result[1]+' · '+lookup(result[2]==='blocked'?'Blocked':'Active');
    let m=value.match(/^(\d+) customers · (\d+) active · (\d+) blocked$/);
    if(m)return m[1]+' '+lookup('Customers')+' · '+m[2]+' '+lookup('Active')+' · '+m[3]+' '+lookup('Blocked');
    m=value.match(/^(Last login|Access changed by|All requests for this email) (.+)$/);
    if(m)return lookup(m[1])+' '+m[2];
    m=value.match(/^(\d+) (months|years)$/i);
    if(m)return m[1]+' '+lookup(m[2]);
    m=value.match(/^([^:]{1,65}):(?: (.*))?$/);
    if(m && (lookup(m[1])||lookup(m[1]+':')))return (lookup(m[1])||lookup(m[1]+':')).replace(/:$/,'')+':'+(m[2]?' '+m[2]:'');
    m=value.match(/^([\d$€₹., ]+\s*\/\s*GB\/)month$/);
    if(m)return m[1]+lookup('month');
    return text;
  }
  // Associate each translated output with its source. Treat application edits as new input.
  function render(node,field,value,write){
    let records=originals.get(node);
    if(!records){records=new Map();originals.set(node,records)}
    const previous=records.get(field);
    const source=previous?.output===value?previous.source:value;
    const output=translate(source);
    records.set(field,{source,output});
    if(value!==output)write(output);
  }
  function visit(node){
    if(node.nodeType===3){
      const p=node.parentElement;
      if(!p || !node.data.trim() || p.closest(ignore))return;
      if(p.matches('[data-profile-name]') && !originals.has(node) && clean(node.data)!=='CloudWise user')return;
      if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.value=p.value;
      render(node,'text',node.data,x=>node.data=x);
    }else if(node.nodeType===1 && !node.closest(ignore)){
      for(const a of attributes)if(node.hasAttribute(a))render(node,a,node.getAttribute(a),x=>node.setAttribute(a,x));
    }
  }
  function scan(root){
    visit(root);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
    while(walker.nextNode())visit(walker.currentNode);
  }
  const observer=new MutationObserver(batch=>{
    for(const change of batch){
      if(change.type==='childList'){
        for(const item of change.addedNodes)if(item.isConnected)scan(item);
      }else if(change.target.isConnected)visit(change.target);
    }
  });
  function close(){
    selector.classList.remove('open');
    trigger.setAttribute('aria-expanded','false');
  }
  async function changeLanguage(code,persist=true){
    if(!allowed(code))return;
    const request=++revision;
    try{
      if(code!=='en'&&!cache.has(code)){
        const res=await fetch('/locales/'+code+'/translation.json',{cache:'no-cache'});
        if(!res.ok)throw Error('Missing locale');
        const entries=Object.entries(await res.json()).map(([k,v])=>[clean(k).toLowerCase(),v]);
        cache.set(code,new Map(entries));
      }
    }catch(err){
      if(request===revision)window.alert('Language unavailable. Check your CloudWise server and try again.');
      return;
    }
    if(request!==revision)return;
    lang=code;
    dictionary=cache.get(code)||new Map();
    if(persist)try{localStorage.setItem(key,code)}catch{}
    document.documentElement.lang=lang;
    if(!selector)return;
    selector.querySelector('[data-language-current]').textContent=names[lang];
    for(const b of selector.querySelectorAll('[data-language-option]')){
      const chosen=b.dataset.languageOption===lang;
      b.classList.toggle('selected',chosen);
      b.setAttribute('aria-pressed',String(chosen));
    }
    scan(document.body);
    if(document.querySelector('title'))scan(document.querySelector('title'));
    window.dispatchEvent(new CustomEvent('cloudwise:language',{detail:lang}));
  }
  window.CloudWiseI18n={getLanguage:()=>lang,setLanguage:changeLanguage,t:(s,fallback)=>lookup(s)||fallback||translate(s)};
  // Browser dialogs render outside the DOM. Only translate recognized interface strings.
  for(const method of ['alert','confirm']){
    if(typeof window[method]!=='function')continue;
    const original=window[method].bind(window);
    window[method]=message=>original(typeof message==='string'?message.split('\n').map(translate).join('\n'):message);
  }
  function init(){
    selector=document.createElement('div');
    selector.className='language-selector';
    selector.translate=false;
    selector.innerHTML='<button type="button" class="language-trigger" aria-expanded="false" aria-controls="cw-languages">◎ <span data-language-current>English</span> ▾</button><div id="cw-languages" class="language-menu"></div>';
    trigger=selector.firstElementChild;
    const menu=selector.lastElementChild;
    for(const [code,label] of Object.entries(names)){
      const button=document.createElement('button');
      button.type='button';button.lang=code;button.dataset.languageOption=code;button.textContent=label;
      button.onclick=()=>{close();trigger.focus();changeLanguage(code)};
      menu.append(button);
    }
    const slot=document.querySelector('[data-language-slot]');
    const host=document.querySelector('.top-bar')||document.querySelector('header .theme-toggle')?.parentElement;
    if(slot)slot.replaceWith(selector);
    else if(host)host.prepend(selector);
    else {selector.classList.add('floating-language');document.body.append(selector)}
    trigger.onclick=()=>{
      const open=selector.classList.toggle('open');
      trigger.setAttribute('aria-expanded',String(open));
      if(open)menu.querySelector('[lang="'+lang+'"]').focus();
    };
    selector.onkeydown=e=>{
      if(e.key==='Escape'){close();trigger.focus()}
      if(['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();selector.classList.add('open');trigger.setAttribute('aria-expanded','true');
        const buttons=[...menu.children],at=buttons.indexOf(document.activeElement);
        buttons[(at+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();
      }
    };
    document.addEventListener('click',e=>{if(!selector.contains(e.target))close()});
    document.addEventListener('focusin',e=>{if(!selector.contains(e.target))close()});
    window.addEventListener('storage',e=>{if(e.key===key)changeLanguage(allowed(e.newValue)?e.newValue:'en',false)});
    addEventListener('pageshow',e=>{if(e.persisted)changeLanguage(saved()||'en',false)});
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
    const code=saved();
    changeLanguage(allowed(code)?code:'en',false);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
})();
