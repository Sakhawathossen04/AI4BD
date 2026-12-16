'use strict'
{
  const $ = (selector, scope = document) => scope.querySelector(selector)
  const all = (selector, scope = document) => [
    ...scope.querySelectorAll(selector),
  ]
  const menu = $('.mobile'),
    nav = $('#mainnav')
  if(menu && nav){
  function closeMenus(except) {
    all('details', nav).forEach((d) => {
      if (d !== except) d.open = false
    })
  }
  function showMenu(on) {
    menu.setAttribute('aria-expanded', String(on))
    nav.classList.toggle('visible', on)
    if (!on) closeMenus()
  }
  menu.onclick = () => showMenu(!nav.classList.contains('visible'))
  all('summary', nav).forEach((s) =>
    s.addEventListener('click', () => closeMenus(s.parentElement)),
  )
  function outside(e) {
    if (!nav.contains(e.target) && !menu.contains(e.target)) showMenu(false)
  }
  document.addEventListener('click', outside)
  document.addEventListener('focusin', outside)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const current = $('details[open] summary', nav)
      if (current) {
        current.focus()
        closeMenus()
      } else if (nav.classList.contains('visible')) {
        menu.focus()
        showMenu(false)
      }
    }
  })
  }
  const strip = $('.announcement')
  if (strip) {
    const key = 'dismissed-' + strip.textContent.trim()
    try {
      strip.hidden = sessionStorage.getItem(key) === '1'
    } catch {}
    $('[data-dismiss]').onclick = () => {
      strip.hidden = true
      try {
        sessionStorage.setItem(key, '1')
      } catch {}
    }
  }
  all('input[name=compare]').forEach(
    (box) =>
      (box.onchange = () => {
        if (!$('input[name=compare]:checked')) box.checked = true
        all('[data-compare]').forEach((a) => {
          if (a.dataset.compare === box.value) a.hidden = !box.checked
        })
      }),
  )
  all('[data-amount]').forEach(
    (b) =>
      (b.onclick = () => {
        $('input[name=amount]').value = b.dataset.amount
        all('[data-amount]').forEach((a) =>
          a.setAttribute('aria-pressed', String(a === b)),
        )
      }),
  )
  const occupation = $('select[name="occupation"]')
  if (occupation) {
    const org = occupation.form.elements.institution
    const sync = () => {org.required = occupation.value === 'Student'}
    occupation.addEventListener('change',sync)
    sync()
  }
  const first = $('form[data-action="code"],form[data-action="password"]')
  if (first) {
    try {
      if (!first.elements.email.readOnly) first.elements.email.value = sessionStorage.getItem('pending-email') || ''
      sessionStorage.removeItem('pending-email')
    } catch {}
    $('[data-change-email]').onclick = () => {
      $('#verify').hidden = true
      first.hidden = false
      $('.status', first).textContent = ''
      first.elements.email.focus()
    }
    $('[data-resend]').onclick = async (e) => {
      if (first.dataset.busy) return
      const status = $('#verify .status')
      status.textContent = document.documentElement.lang === 'bn' ? 'কোড পাঠানো হচ্ছে…' : 'Sending a new code…'
      e.currentTarget.disabled = true
      $('[data-change-email]').disabled = true
      const submit = $('#verify button[type="submit"]')
      submit.disabled = true
      try {
        await post(first)
        if ($('.status',first).classList.contains('error')) {
          status.classList.add('error')
          status.textContent = $('.status',first).textContent
        }
      } finally {
        $('[data-resend]').disabled = false
        $('[data-change-email]').disabled = false
        submit.disabled = false
      }
    }
  }
  function redirect(path) {
    if (!/^\/(?!\/)/.test(path) || path.includes('\\')) path = '/dashboard'
    const target = new URL(path, location.origin)
    if (target.origin !== location.origin || target.pathname.startsWith('//')) {
      location.assign('/dashboard')
      return
    }
    const dest = (document.documentElement.lang === 'bn' ? '/bn' : '') +
      target.pathname + target.search
    // Fragment-only navigation does not fetch the server's updated HTML.
    if (target.hash && dest === location.pathname + location.search) {
      history.replaceState(null, '', dest + target.hash)
      location.reload()
      return
    }
    location.assign(dest + target.hash)
  }
  async function post(form, mode) {
    if (form.dataset.busy) return
    if (form.classList.contains('confirm') && !confirm('Confirm this change?'))
      return
    const data = new FormData(form),
      body = Object.fromEntries(data)
    if (form.classList.contains('wizard')) body.mode = mode
    if (body.action === 'cohort') body.tracks = data.getAll('tracks')
    all('[type="datetime-local"]', form).forEach((el) => {
      if (el.value) body[el.name] = new Date(el.value + '+06:00').toISOString()
    })
    const status = $('.status', form)
    status.textContent = 'Saving…'
    status.classList.remove('error')
    form.dataset.busy = 'yes'
    const buttons = all('button', form)
    buttons.forEach((el) => (el.disabled = true))
    try {
      const response = await fetch('/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-AI4BD': '1' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      })
      const result = await response.json()
      if (!response.ok || !result.ok) {
        status.classList.add('error')
        status.textContent = result.message || 'Please try again.'
        return
      }
      status.textContent = result.message || ''
      if (body.action==='assist.draft'||body.action==='assist.lesson') {
        status.scrollIntoView({block:'nearest'})
        return
      }
      if (result.version) {
        form.elements.version.value = result.version
        $('.draft-time', form).textContent =
          'Last saved · ' +
          new Intl.DateTimeFormat('en-GB', {
            timeStyle: 'medium',
            timeZone: 'Asia/Dhaka',
          }).format(new Date()) +
          ' Dhaka'
        return true
      }
      if (result.challenge) {
        const verify = $('#verify'),
          f = $('form', verify)
        const instructions = $('[data-instructions]',verify)
        if (instructions) instructions.textContent = (document.documentElement.lang === 'bn'
          ? 'যাচাই কোডের জন্য এই ইমেইলটি দেখুন — ' : 'Check your inbox and spam folder for a code sent to ') + body.email
        if(form===first && !form.hidden) f.reset()
        else f.elements.code.value = ''
        f.elements.email.value = body.email
        f.elements.challenge.value = result.challenge
        status.textContent = ''
        $('.status', f).classList.remove('error')
        $('.status', f).textContent = result.devCode
          ? 'Local verification code · ' + result.devCode
          : document.documentElement.lang === 'bn' ? 'সর্বশেষ কোডটি ব্যবহার করুন।' : 'Use the latest code. Earlier codes no longer work.'
        verify.hidden = false
        form.hidden = true
        f.elements.code.focus()
      }
      if (result.pending)
        try {
          sessionStorage.setItem('pending-email', result.pending)
        } catch {}
      if (result.path)
        redirect(
          !result.onboarding && !result.reauth && ['verify','password'].includes(body.action) ? body.next || '/dashboard' : result.path,
        )
      if (body.action === 'inquiry') {
        all('label, fieldset, .fields, .choices, button, small', form).forEach(
          (el) => (el.hidden = true),
        )
        status.tabIndex = -1
        status.focus()
      }
    } catch {
      status.textContent =
        'Could not confirm the request. Check your connection and try again.'
      status.classList.add('error')
    } finally {
      delete form.dataset.busy
      buttons.forEach((el) => (el.disabled = false))
    }
  }
  function wizard(f) {
    const steps = all('[data-step]', f),
      next = $('[data-next]', f),
      back = $('[data-back]', f),
      submit = $('[data-submit]', f)
    let current = 0
    f.noValidate = true
    function checkStep(i) {
      for (const input of all('input,select,textarea', steps[i]))
        if (!input.reportValidity()) return false
      if (i === 2) {
        const values = all('select', steps[2])
          .map((s) => s.value)
          .filter(Boolean)
        if (new Set(values).size !== values.length) {
          $('.status', f).textContent =
            'Choose a different track for each preference.'
          return false
        }
      }
      return true
    }
    function show(i, focus = true) {
      current = i
      steps.forEach((el, j) => (el.hidden = j !== i))
      all('.steps li').forEach((el, j) => {
        el.setAttribute('aria-current', j === i ? 'step' : 'false')
        el.classList.toggle('done', i > j)
      })
      back.hidden = i === 0
      next.hidden = i === 3
      submit.hidden = i !== 3
      $('.status', f).textContent = ''
      if (i === 3) {
        const out = $('#review-summary')
        out.replaceChildren()
        for (const el of all(
          'input:not([type=hidden],[type=checkbox]),select,textarea',
          f,
        )) {
          if (!el.value) continue
          const dt = document.createElement('dt'),
            dd = document.createElement('dd')
          dt.textContent = el
            .closest('label')
            .firstChild.textContent.replace('*', '')
          dd.textContent =
            el.tagName === 'SELECT' ? el.selectedOptions[0].text : el.value
          out.append(dt, dd)
        }
      }
      if (focus) {
        const h = $('h2', steps[i])
        h.tabIndex = -1
        h.focus({ preventScroll: true })
        f.scrollIntoView({ block: 'start' })
      }
    }
    next.onclick = async () => {
      if (checkStep(current) && (await post(f, 'draft'))) show(current + 1)
    }
    back.onclick = () => show(current - 1)
    $('[data-save]', f).onclick = () => post(f, 'draft')
    show(0, false)
    f.onsubmit = (e) => {
      e.preventDefault()
      if (current !== 3) {
        next.click()
        return
      }
      if (checkStep(3)) post(f, 'submit')
    }
  }
  for (const f of all('form.post')) {
    if (f.classList.contains('wizard')) wizard(f)
    else
      f.onsubmit = (e) => {
        e.preventDefault()
        post(f)
      }
  }
}
