'use strict'
{
  const all = sel => [...document.querySelectorAll(sel)]
  for(const select of all('form[data-action="lms.lesson"] select[name="type"]')){
    function show(){
      select.form.querySelector('[data-quiz]').hidden=select.value==='none'
      select.form.querySelector('[data-choice]').hidden=select.value!=='choice'
    }
    select.addEventListener('change',show)
    show()
  }
  for(const input of all('[data-invites]')){
    input.onchange=async()=>{
      const f=input.files[0]
      if(!f)return
      if(f.size>26000){input.value=''; alert('Please use a CSV smaller than 26 KB.');return}
      input.form.elements.emails.value=(await f.text()).replace(/^"?email"?\s*[\n\r]/i,'').replaceAll('"','')
    }
  }
  const bytes=s=>new TextEncoder().encode(s)
  function join(...blocks) {
    const raw=blocks.map(v=>typeof v==='string'?bytes(v):v)
    const out=new Uint8Array(raw.reduce((n,b)=>n+b.length,0))
    let i=0
    for(const b of raw){out.set(b,i);i+=b.length}
    return out
  }
  function save(name,type,body){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([body],{type}))
    link.download=name
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }
  // One landscape page. Render locally with AI4BD's fonts, including Bangla glyphs.
  async function certificate(data){
    await Promise.all([document.fonts.load('600 80px Source'),document.fonts.load('600 64px Bangla','সনদ'),document.fonts.ready])
    const canvas=document.createElement('canvas')
    canvas.width=2100;canvas.height=1485
    const ctx=canvas.getContext('2d')
    const red='#801323', navy='#142d48'
    ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,2100,1485)
    ctx.lineWidth=5;ctx.strokeStyle=red;ctx.strokeRect(55,55,1990,1375)
    ctx.lineWidth=2;ctx.strokeRect(72,72,1956,1341)
    function text(value,y,size,colour=navy,face='DM',x=1050,width=1740){
      ctx.fillStyle=colour;ctx.textAlign='center'
      ctx.font='600 '+size+'px '+face+', Bangla, sans-serif'
      ctx.fillText(value,x,y,width)
    }
    text('AI4BD',220,83,red)
    text('CERTIFICATE OF COMPLETION',408,88,navy,'Source')
    text('This certificate is awarded to',560,47)
    text(data.name,733,112,red,'Source')
    text('for completing the requirements of',865,44)
    text(data.title,996,70,navy,'Source')
    text('Issued by AI4BD   /   '+data.date,1210,42,navy,'DM',860,1320)
    text(data.url,1305,27,red,'DM',860,1380)
    const cell=Math.floor(258/data.qr.length)
    ctx.fillStyle='#000'
    data.qr.forEach((row,y)=>[...row].forEach((v,x)=>{
      if(v==='1')ctx.fillRect(1660+x*cell,1100+y*cell,cell,cell)
    }))
    const image=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.96).split(',')[1]),x=>x.charCodeAt(0))
    const draw='q 842 0 0 595 0 0 cm /Picture Do Q\n'
    const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Picture 4 0 R >> >> /Contents 5 0 R >>',
      join('<< /Type /XObject /Subtype /Image /Width 2100 /Height 1485 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n',image,'\nendstream'),
      '<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream']
    let pdf=bytes('%PDF-1.4\n'),xref='xref\n0 6\n0000000000 65535 f \n'
    objects.forEach((obj,i)=>{
      xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n'
      pdf=join(pdf,(i+1)+' 0 obj\n',obj,'\nendobj\n')
    })
    return join(pdf,xref,'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n')
  }
  // ZIP store mode avoids recompressing the JPEG-backed PDFs.
  function zip(files){
    const le=(n,len=4)=>Uint8Array.from({length:len},(_,i)=>n>>>(8*i)&255)
    const records=[],directory=[]
    let offset=0
    for(const [file,data] of files){
      const name=bytes(file)
      let crc=-1
      for(const b of data){
        crc^=b
        for(let i=0;i<8;i++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1
      }
      const info=join(le(20,2),le(0),le(0x58210000),le(~crc),le(data.length),le(data.length),le(name.length,2),le(0,2))
      const local=join(le(0x04034b50),info,name,data)
      records.push(local)
      directory.push(join(le(0x02014b50),le(20,2),info,le(0),le(0),le(0,2),le(offset),name))
      offset+=local.length
    }
    const index=join(...directory)
    return join(...records,index,le(0x06054b50),le(0),le(files.length,2),le(files.length,2),le(index.length),le(offset),le(0,2))
  }
  for(const btn of all('[data-copy],[data-certificate],[data-archive],[data-csv]')){
    btn.onclick=async()=>{
      const d=btn.dataset
      const label=btn.textContent
      btn.disabled=true
      try{
        if(d.copy){await navigator.clipboard.writeText(d.copy);btn.textContent='Copied';return}
        if(d.csv){save('AI4BD-team.csv','text/csv;charset=utf-8','\ufeff'+d.csv);return}
        btn.textContent='Preparing…'
        const items=d.certificate?[btn]:all('[data-certificate]')
        const files=[]
        for(const el of items){
          const item=JSON.parse(el.dataset.certificate)
          files.push(['AI4BD-'+item.code.slice(0,12)+'.pdf',await certificate(item)])
        }
        if(d.certificate)save(files[0][0],'application/pdf',files[0][1])
        else save('AI4BD-certificates.zip','application/zip',zip(files))
      }catch{alert('Could not complete this action. Please try again.')}
      finally{btn.disabled=false;if(!d.copy)btn.textContent=label}
    }
  }
}

{
  const toggle=document.querySelector('[data-rail-toggle]')
  if(toggle){
    toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))
    toggle.parentElement.addEventListener('keydown',e=>{
      if(e.key==='Escape' && toggle.getAttribute('aria-expanded')==='true'){
        toggle.setAttribute('aria-expanded','false')
        toggle.focus()
      }
    })
  }
}

{
  const bn=document.documentElement.lang==='bn'
  for(const form of document.querySelectorAll('form[data-action="verify"],form[data-action="password"],form[data-action="register"],form[data-action="changePassword"]')){
    const inputs=[...form.querySelectorAll('input[type="password"]')]
    if(!inputs.length)continue
    const button=document.createElement('button')
    button.className='textbutton password-visibility'
    button.type='button'
    function reveal(on){
      inputs.forEach(input=>input.type=on?'text':'password')
      button.setAttribute('aria-pressed',String(on))
      button.textContent=on?(bn?'পাসওয়ার্ড লুকান':'Hide password'):(bn?'পাসওয়ার্ড দেখুন':'Show password')
    }
    reveal(false)
    button.onclick=()=>reveal(inputs[0].type==='password')
    form.addEventListener('reset',()=>reveal(false))
    form.addEventListener('submit',()=>reveal(false))
    const label=inputs.at(-1).closest('label')
    ;(label.closest('.fields')||label).after(button)
    if(inputs.length>=2){
      const [password,confirmation]=inputs.slice(-2)
      const check=()=>confirmation.setCustomValidity(confirmation.value&&password.value!==confirmation.value?
        (bn?'পাসওয়ার্ড দুটো মিলছে না।':'Passwords do not match.'):'')
      inputs.forEach(input=>input.addEventListener('input',check))
      form.addEventListener('reset',()=>confirmation.setCustomValidity(''))
    }
  }
}

for(const report of document.querySelectorAll('[data-report]')){
  const refresh=()=>report.form.querySelector('[data-length]').textContent=report.value.length+' / 4000'
  report.addEventListener('input',refresh)
  refresh()
}
for(const total of document.querySelectorAll('output[data-total]')){
  const calculate=()=>{
    total.value=[...total.form.querySelectorAll('input[name^="mark"]')].reduce((n,input)=>n+Number(input.value),0)+' / 100'
  }
  total.form.addEventListener('input',calculate)
  calculate()
}
