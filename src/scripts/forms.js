function initForms(cfg) {
  const email=cfg.contactEmail||'info@ai4bd.org';
  function message(form,text,error=false){const p=form.querySelector('.form-status');p.textContent=text;p.dataset.error=String(error);return p;}
  function draft(form,subject,body){
    const p=message(form,'Email draft prepared. Nothing has been sent. ');
    const a=document.createElement('a');a.href=`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;a.textContent='Open email draft';p.append(a);
  }
  async function post(url,data){
    const target=new URL(url,location.href);if(target.protocol!=='https:'&&!(target.origin===location.origin&&['localhost','127.0.0.1'].includes(location.hostname)))throw Error('Use a secure HTTPS service URL.');
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
    try{const response=await fetch(target,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal,credentials:'omit'});if(!response.ok)throw Error('Service did not accept the request.');const result=await response.json();if(result.ok!==true)throw Error('Service did not confirm success.');return result;}finally{clearTimeout(timer);}
  }
  document.querySelectorAll('[data-form]').forEach(form=>{
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(!form.reportValidity())return;
    const data=Object.fromEntries(new FormData(form));const type=form.dataset.form;
    const endpoint={newsletter:cfg.newsletterEndpoint,partnership:cfg.partnershipEndpoint,donation:cfg.checkoutEndpoint}[type];
    if(type==='donation'){data.amount=Number(data.amount);data.currency='USD';if(!Number.isFinite(data.amount)||data.amount<1||data.amount>1000000){message(form,'Enter a valid amount in USD.',true);return;}}
    if(!endpoint){
      if(type==='newsletter')draft(form,'AI4BD newsletter request',`Please add ${data.email} to AI4BD updates.\nI am requesting fellowship and event information.`);
      if(type==='partnership')draft(form,'AI4BD partnership inquiry',`Name: ${data.name}\nEmail: ${data.email}\nOrganization: ${data.organization||'Not provided'}\nRole: ${data.role}\nTrack: ${data.track}\n\n${data.message}`);
      if(type==='donation')draft(form,'AI4BD sponsorship inquiry',`Name: ${data.name}\nEmail: ${data.email}\nProposed donation: USD ${data.amount.toFixed(2)}\n\nPlease share the approved donation process.`);
      return;
    }
    const submit=form.querySelector('button[type=submit]');submit.disabled=true;message(form,'Connecting to configured service…');
    try{const result=await post(endpoint,data);if(type==='donation'){const url=new URL(result.checkoutUrl);if(url.protocol!=='https:' || url.username || url.password || !cfg.checkoutOrigins.includes(url.origin))throw Error('Checkout URL is not on the approved origin list.');message(form,'Opening the configured checkout. Payment is not yet confirmed.');location.assign(url.href);}else{form.reset();message(form,type==='newsletter'?'Subscription confirmed by the configured service.':'Inquiry accepted by the configured service.');}}catch(err){message(form,'The service could not confirm this request. Please try again or contact AI4BD directly.',true);}finally{submit.disabled=false;}
  });
  form.querySelector('button[type=submit]').disabled=false;
  });
}
