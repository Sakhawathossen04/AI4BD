"""Optional QA. Requires Python Playwright and Chromium. No external requests."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlsplit, unquote
import base64, re
from playwright.sync_api import sync_playwright
import json, os, shutil
PROJECT=Path(__file__).resolve().parents[1]
ROOT=PROJECT/"dist"
ARTIFACTS=PROJECT/"artifacts"
ARTIFACTS.mkdir(exist_ok=True)
PAGES=['index.html','programs.html','about.html','partner.html','donate.html','contact.html','privacy.html','terms.html','404.html']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
# Render locally authored bytes directly: this environment blocks browser URL navigation.
# No external URLs are requested or bypassed.
base='https://ai4bd.test/'
results=[];errors=[];blocked=[]
def check(condition,name):
 assert condition,name
 results.append(name)
try:
 with sync_playwright() as p:
  exe=shutil.which('chromium') or shutil.which('google-chrome')
  browser=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox'])
  context=browser.new_context(viewport={'width':1440,'height':1000})
  context.route('**/*',lambda route:(blocked.append(route.request.url),route.abort()))
  page=None
  viewport={'width':1440,'height':1000}
  def load(file):
   global page
   if page is not None:page.close()
   page=context.new_page()
   page.set_viewport_size(viewport)
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   html=(ROOT/file).read_text()
   html=re.sub(r'<link rel="stylesheet" href="/?assets/css/main.css">',lambda _: '<style>'+ (ROOT/'assets/css/main.css').read_text()+'</style>',html)
   for script in ['config.js','app.js']:
    html=re.sub(rf'<script defer src="/?assets/js/{script}"></script>','',html)
   html=html.replace('</body>','<script>'+ (ROOT/'assets/js/config.js').read_text()+'</script><script>'+ (ROOT/'assets/js/app.js').read_text()+'</script></body>')
   def inline(m):
    data=base64.b64encode((ROOT/m.group(2)).read_bytes()).decode()
    return m.group(1)+'data:image/svg+xml;base64,'+data+'"'
   html=re.sub(r'(src="|href=")/?(assets/images/[^" ]+\.svg)"',inline,html)
   page.set_content(html,wait_until='load')
   return page
  for file in PAGES:
   load(file);check(page.title().endswith('| AI4BD'),f'{file}: rendered title');check(page.locator('h1').count()==1,f'{file}: one h1')
   check(page.locator('body').evaluate('(e)=>e.scrollWidth<=window.innerWidth'),f'{file}: desktop fits')
   for a in page.locator('a[href]').all():
    href=a.get_attribute('href');u=urlsplit(href)
    if u.scheme or u.netloc:continue
    path=ROOT/((u.path.lstrip('/') or 'index.html') if u.path else file);check(path.is_file(),f'{file}: local link {href}')
    if u.fragment:
     # no navigation during page scan; check generated source for fragment id
     check(f'id="{unquote(u.fragment)}"' in path.read_text(),f'{file}: fragment {href}')
   for img in page.locator('img').all():
    img.scroll_into_view_if_needed();check(img.evaluate('(e)=>e.complete&&e.naturalWidth>0'),f'{file}: image loads')
  load('index.html');page.locator('[data-group=diversity][data-value="100"]').click();check(page.locator('#bias').inner_text()=='21%','Simulator diversity updates bias');check(page.locator('#accuracy').inner_text()=='79%','Simulator accuracy updates');check(page.locator('#represented').inner_text()=='4.40M','Simulator representation updates');page.locator('[data-group=quality][data-value="100"]').click();check(page.locator('#accuracy').inner_text()=='96%','Simulator quality updates');page.locator('#sim-reset').click();check(page.locator('#bias').inner_text()=='50%' and page.locator('#represented').inner_text()=='2.20M','Simulator resets');check(page.locator('[data-legacy-impact]').count()==0,'Unverified testimonials hidden by default')
  page.locator('#news-email').fill('test@example.com');page.locator('[data-form=newsletter] button').click();check('Nothing has been sent' in page.locator('[data-form=newsletter] .form-status').inner_text(),'Newsletter safe draft');check(page.locator('[data-form=newsletter] .form-status a').get_attribute('href').startswith('mailto:info@ai4bd.org?'),'Newsletter draft link')
  load('programs.html');check(page.locator('[data-application]').count()==4,'Four application links');check(page.locator('.faq details').count()==4,'Four FAQs');page.locator('.faq summary').first.click();check(page.locator('.faq details').first.get_attribute('open') is not None,'FAQ opens')
  load('partner.html');page.locator('#partner-role').select_option(label='Industry Practitioner / Mentor');check(page.locator('#partner-role').input_value()=='Industry Practitioner / Mentor','Mentor role selection');page.locator('#partner-name').fill('QA Test');page.locator('#partner-email').fill('test@example.com');page.locator('#partner-org').fill('Test organization');page.locator('#partner-track').select_option(label='AI Product');page.locator('#partner-message').fill('Browser smoke test only.');page.locator('[data-form=partnership] button[type=submit]').click();check('Nothing has been sent' in page.locator('[data-form=partnership] .form-status').inner_text(),'Partnership safe draft')
  load('donate.html');page.locator('[data-amount="500"]').click();check(page.locator('#amount').input_value()=='500','Donation preset');page.locator('#amount').fill('123.45');check(page.locator('[data-amount][aria-pressed=true]').count()==0,'Donation custom amount');page.locator('#donor-name').fill('QA Test');page.locator('#donor-email').fill('test@example.com');page.locator('#donate-submit').click();check('Nothing has been sent' in page.locator('[data-form=donation] .form-status').inner_text(),'Donation safe draft');check('123.45' in page.locator('[data-form=donation] .form-status a').get_attribute('href'),'Donation draft includes amount')
  load('index.html');page.screenshot(path=str(ARTIFACTS/'desktop.png'),full_page=True,animations='disabled');
  viewport={'width':390,'height':844}
  for file in PAGES:
   load(file);check(page.locator('body').evaluate('(e)=>e.scrollWidth<=window.innerWidth'),f'{file}: mobile fits');page.locator('.menu-toggle').click();check(page.locator('#site-nav').is_visible(),f'{file}: mobile menu opens');page.keyboard.press('Escape');check(page.locator('#site-nav').is_hidden(),f'{file}: mobile menu closes')
  load('index.html');page.screenshot(path=str(ARTIFACTS/'mobile.png'),full_page=True,animations='disabled')
  check(not errors,'No browser console or page errors');check(not blocked,'No external resources requested during local test')
  browser.close()
finally:
 (ARTIFACTS/'browser-results.json').write_text(json.dumps({'passed_checks':len(results),'checks':results,'browser_errors':errors,'external_requests_blocked':blocked,'scope':'Browser-rendered local HTML with inline assets (URL navigation restricted by environment); internal links checked structurally, no external applications, mail, payments, APIs or production services tested.'},indent=2))
print(f'Passed {len(results)} checks; browser errors: {len(errors)}')
