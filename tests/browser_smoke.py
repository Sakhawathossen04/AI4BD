"""Optional browser test. Uses a disposable local database and never sends email."""
import os
import re
import socket
import subprocess
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
errors = []

def prepare(page):
    page.set_default_timeout(8000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
    page.on("dialog", lambda d: d.accept())

def login(page, base, path, email):
    page.goto(base+path)
    page.fill('form[data-action=code] input[name=email]',email)
    page.click('form[data-action=code] button')
    page.wait_for_selector('#verify:not([hidden]) .status')
    otp = re.search('[0-9]{8}',page.locator('#verify .status').inner_text())[0]
    page.fill('input[name=code]',otp)
    page.click('form[data-action=verify] button')
    page.wait_for_selector('form[data-action=verify]',state="detached")

def run(base):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=['--disable-dev-shm-usage','--disable-gpu','--no-proxy-server'])
        page = browser.new_page(viewport={"width":390,"height":844})
        prepare(page)
        page.goto(base+'/')
        page.click('#motion')
        assert page.locator('main .trackcard').count() == 0
        page.locator('.division').filter(has_text='AI4BD Accelerate').click()
        page.wait_for_url('**/programs')
        assert page.locator('main .trackcard').count() == 3
        page.click('main a[href="/programs/compare"]')
        page.wait_for_url('**/programs/compare')
        page.goto(base+'/')
        page.locator('.division').filter(has_text='AI4BD Research Lab').click()
        page.wait_for_url('**/research')
        assert page.inner_text('h1') == 'AI4BD Research Lab'
        page.click('button.mobile')
        page.locator('summary').filter(has_text='Research').first.click()
        page.click('#mainnav a[href="/research"]')
        page.wait_for_url('**/research')
        page.click('.lang')
        page.wait_for_url('**/bn/research')
        page.click('.lang')
        page.wait_for_url('**/research')
        page.goto(base+'/programs.html#ai-ml')
        page.wait_for_url('**/programs/ai-ml')
        page.goto(base+'/partner.html?role=academic#inquiry')
        page.wait_for_url('**/partners/inquiry?role=academic')
        assert page.locator('[name=topic]').input_value()=='Academic partner'
        page.goto(base+'/learn/bangla-ai-simulator')
        for v in [80,90]:
            page.click('[data-value="%i"]'%v)
        assert [page.inner_text('#'+i) for i in ['bias','accuracy','represented']]==['20%','80%','3.52M']
        page.click('#sim-reset')
        assert page.inner_text('#represented')=='2.20M'
        print("Mobile navigation, language, legacy URLs, simulator OK",flush=True)
        login(page,base,'/apply/demo-research-lab?track=research-internship','fellow@example.test')
        page.fill('input[name=name]','Example applicant')
        page.fill('input[name=school]','Test campus')
        page.click('button[data-save]')
        page.wait_for_selector('text=Draft saved.')
        page.goto(base+'/dashboard')
        page.click('text=Resume draft')
        assert page.locator('[name=name]').input_value()=='Example applicant'
        page.click('button[data-next]')
        page.fill('textarea[name=skills]','Python and multilingual NLP')
        page.fill('input[name=hours]','10')
        page.click('button[data-next]')
        page.wait_for_selector('select[name=track]')
        assert page.locator('[name=track]').input_value()=='research-internship'
        page.fill('textarea[name=statement]','Evaluate regional Bangla')
        page.click('button[data-next]')
        page.check('[name=consent]')
        page.click('button[data-submit]')
        page.wait_for_url('**/dashboard')
        page.wait_for_selector('text=Submitted')
        print('Draft save/resume, application, dashboard OK',flush=True)
        admin=browser.new_page(viewport={"width":1320,"height":980})
        prepare(admin)
        login(admin,base,'/admin','admin@example.test')
        row=admin.locator('details.record').filter(has_text='Example applicant').first
        row.locator('summary').first.click()
        decision=row.locator('form[data-action=decision]')
        decision.locator('select[name=status]').select_option('offered')
        decision.locator('textarea').fill('Offer now available')
        decision.locator('button').click()
        admin.wait_for_url('**/admin?tab=reviews')
        page.reload()
        page.click('text=Accept offer')
        page.wait_for_selector('text=Enrolled')
        print('Staff decision and acceptance OK',flush=True)
        page.click('text=Project workspace')
        page.fill('[name=summary]','Sample proposal for testing')
        page.fill('[name=url]','https://example.test/project')
        with page.expect_navigation():
            page.click('text=Submit for review')
        page.wait_for_selector('text=Awaiting review')
        admin.goto(page.url)
        admin.select_option('[name=status]','Approved')
        admin.fill('textarea[name=comment]','Keep documenting your experiments')
        with admin.expect_navigation():
            admin.click('text=Send assessment')
        page.reload()
        page.wait_for_selector('text=Reviewer feedback')
        print('Project workspace and approval OK',flush=True)
        page.goto(base+'/sponsor')
        page.click('[data-amount="50"]')
        page.fill('[name=name]','Example applicant')
        page.fill('[name=message]','Sample sponsor enquiry')
        page.check('[name=consent]')
        page.click('form[data-action=inquiry] button[type=submit]')
        page.wait_for_selector('text=No payment has been taken.')
        print('Sponsorship OK',flush=True)
        admin.goto(base+'/admin?tab=content')
        admin.locator('summary').filter(has_text='Create entry').first.click()
        post=admin.locator('[data-action=content]').first
        post.locator('[name=type]').select_option('events')
        for k,v in {'title':'Example Clinic','slug':'clinic','tag':'Test','summary':'Sample','body':'Bring a sample','date':'2099-03-01T15:00'}.items():
            post.locator('[name='+k+']').fill(v)
        post.locator('[name=published]').check()
        with admin.expect_navigation():
            post.locator('button[type=submit]').click()
        page.goto(base+'/events/clinic')
        page.click('text=Reserve a place')
        page.wait_for_url('**/dashboard')
        assert '15:00 Dhaka' in page.inner_text('main')
        print('Publishing, timezone, registration OK',flush=True)
        for w in [360,390,768,1024,1440]:
            page.set_viewport_size({"width":w,"height":845})
            for path in ['/','/bn/','/bn/programs','/programs/compare','/research','/learn/bangla-ai-simulator','/dashboard','/mentorship/apply','/apply/demo-accelerate','/search?q=AI']:
                page.goto(base+path)
                page.evaluate('document.fonts.ready')
                if page.evaluate('document.documentElement.scrollWidth>window.innerWidth+1'):
                    errors.append(('width',w,path))
        print("Browser issues",errors,flush=True)
        assert not errors
        browser.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0))
            port=sock.getsockname()[1]
        base='http://127.0.0.1:'+str(port)
        env=dict(os.environ,PORT=str(port),NODE_ENV='test',DATABASE_URL='',DB_FILE=str(Path(tmp)/'isolated.db'),
                 DEMO_DATA='true',ADMIN_EMAIL='admin@example.test',VERCEL='',AI4BD_HOSTED='',RESEND_API_KEY='',MAIL_FROM='')
        server=subprocess.Popen(['node','scripts/serve.mjs'],cwd=ROOT,env=env)
        try:
            for attempt in range(50):
                try:
                    with urlopen(base,timeout=2) as response:
                        assert response.status==200
                    break
                except OSError:
                    time.sleep(.15)
            else:
                raise RuntimeError('Local site did not start.')
            run(base)
        finally:
            server.terminate()
            server.wait(timeout=10)
