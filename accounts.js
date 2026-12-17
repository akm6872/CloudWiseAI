(() => {
  const $=id=>document.getElementById(id);
  const modal=$('accounts'), rows=$('accountRows'), notice=$('accessNotice');
  let users=[],busy=false;
  function element(tag,text){
    const e=document.createElement(tag);
    e.textContent=text;
    return e;
  }
  function render(){
    const q=$('findUser').value.trim().toLowerCase();
    const filter=$('userFilter').selectedIndex;
    const count=users.filter(u=>u.blocked).length;
    rows.replaceChildren(element('p',users.length+' customers · '+(users.length-count)+' active · '+count+' blocked'));
    for(const u of users){
      if(filter && u.blocked!==(filter===2)) continue;
      if(!(u.name+' '+u.email).toLowerCase().includes(q)) continue;
      const row=document.createElement('article'), info=document.createElement('div');
      info.append(element('strong',u.name),element('small',u.email));
      info.append(element('small',u.lastLogin?'Last login '+new Date(u.lastLogin).toLocaleString():'No login recorded yet'));
      if(u.updated) info.append(element('small','Access changed by '+u.actor+' · '+new Date(u.updated).toLocaleString()));
      const status=element('b',u.blocked?'Blocked':'Active');
      if(u.blocked) status.className='danger';
      row.append(info,status);
      function action(label,key,verb){
        const button=element('button',label);
        button.disabled=busy;
        if(key==='block') button.className='danger';
        button.onclick=()=>{
          if(confirm((window.CloudWiseI18n?.t(verb.trim())||verb.trim())+" "+u.email+'?')) load({action:key,email:u.email});
        };
        row.append(button);
      }
      if(!u.blocked) action('Send reset code','reset','Email a 15-minute reset code to ');
      if(u.blocked) action('Unblock','unblock','Allow sign-in for ');
      else action('Block','block','End all sessions and block ');
      rows.append(row);
    }
    if(rows.children.length===1) rows.append(element('p','No matching accounts.'));
  }
  async function load(change){
    if(busy)return;
    busy=true;
    $('reloadUsers').disabled=true;
    notice.textContent=change?'Processing request…':'Loading accounts…';
    render();
    async function request(opts){
      const response=await fetch('/api/admin/users',{cache:'no-store',...opts});
      const data=await response.json();
      if(!response.ok) throw Error(data.message||'Please sign in again.');
      return data;
    }
    try{
      const result=change && await request({method:'POST',headers:{'Content-Type':'application/json','X-CloudWise-Action':'manage'},body:JSON.stringify(change)});
      users=(await request()).users.sort((a,b)=>a.name.localeCompare(b.name));
      notice.textContent=result?.message||'';
    }catch(e){users=[];notice.textContent=e.message+' Use Refresh to reload.';}
    finally{busy=false;$('reloadUsers').disabled=false;render();}
  }
  $('manageUsers').onclick=()=>{modal.showModal();$('findUser').focus();load();};
  $('dismissUsers').onclick=()=>modal.close();
  $('reloadUsers').onclick=()=>load();
  $('findUser').oninput=render;
  $('userFilter').onchange=render;
})();
