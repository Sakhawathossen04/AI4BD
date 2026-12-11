function initNavigation(cfg) {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');
  function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false');}
  if(menu && nav){
    menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
    nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();nav.querySelectorAll('details[open]').forEach(x=>x.open=false);}});
    document.addEventListener('click',e=>{if(!e.target.closest('.header-inner')){closeMenu();nav.querySelectorAll('details[open]').forEach(x=>x.open=false);}});
    nav.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)nav.querySelectorAll('details').forEach(other=>{if(other!==d)other.open=false;});}));
    window.matchMedia('(min-width: 761px)').addEventListener('change',closeMenu);
  }
}
