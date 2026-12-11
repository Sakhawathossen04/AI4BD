function initDonation(cfg) {
  const amount=document.querySelector('#amount');
  if(amount){const presets=[...document.querySelectorAll('[data-amount]')];const sync=()=>presets.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.amount)===Number(amount.value))));presets.forEach(b=>b.addEventListener('click',()=>{amount.value=b.dataset.amount;sync();}));amount.addEventListener('input',sync);sync();}
  if(cfg.checkoutEndpoint){document.querySelector('#checkout-notice')?.replaceChildren('Continue to the configured payment provider. No card details are collected here.');document.querySelector('#donate-submit')?.replaceChildren('Continue to checkout');}
}
