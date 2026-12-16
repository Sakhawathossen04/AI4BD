"""HTML form round-trip smoke test. Python 3 with lxml, exclusively on an isolated local demo."""
import http.cookiejar
import json
import os
from pathlib import Path
import socket
import subprocess
import time
import urllib.request as request
from lxml import html

ROOT=Path(__file__).resolve().parents[1]
class Session:
    def __init__(self,base,role,start):
        self.base=base
        self.client=request.build_opener(request.HTTPCookieProcessor(http.cookiejar.CookieJar()), request.ProxyHandler({}))
        self.open(start)
        email=role+'@example.test'
        auth=self.submit('code', email=email)
        self.submit('verify',email=email,code=auth['devCode'],challenge=auth['challenge'])
        self.open(start)

    def open(self,route):
        assert route.startswith('/') and not route.startswith('//')
        doc=self.client.open(self.base+route,timeout=6)
        self.page=html.fromstring(doc.read().decode())
        assert self.page.xpath('//main//h1'),route
        for f in self.page.xpath('//form[@data-action]'):
            assert f.xpath('.//input[@name="action"]/@value')==[f.get('data-action')],route
            assert f.xpath('.//*[@role="status"]'),route
        return self

    def follow(self,prefix,idx=0):
        urls=self.page.xpath('//main//a[starts-with(@href,$p)]/@href',p=prefix)
        return self.open(urls[idx])

    def submit(self,action,idx=0,**fields):
        forms=self.page.xpath('//form[@data-action=$a]',a=action)
        assert forms,action
        form=forms[idx]
        values=dict(form.form_values())
        names={k.get('name') for k in form.xpath('.//*[@name]')}
        assert set(fields)<=names,(action,fields.keys(),names)
        values.update(fields)
        for element in form.xpath('.//*[@required]'):
            assert values.get(element.get('name')),(action,element.get('name'))
        query=request.Request(self.base+form.get('action'),data=json.dumps(values).encode(),headers={
            'Content-Type':'application/json','X-AI4BD':'1','Origin':self.base})
        reply=json.load(self.client.open(query,timeout=8))
        assert reply['ok']
        if 'path' in reply:self.open(reply['path'])
        return reply

def journey(base):
    admin=Session(base,'admin','/admin/learning')
    instructor=Session(base,'instructor','/teaching')
    business=Session(base,'business','/business')
    participant=Session(base,'student','/student')
    invitee=Session(base,'invitee','/student')
    invitee.submit('lms.accept',name='Test Learner',consent='yes')
    invitee.submit('lms.done')
    invitee.submit('lms.start')
    invitee.submit('lms.submit',answer='2')
    assert 'Passed' in invitee.page.text_content()
    participant.open('/student').submit('lms.join',name='Demo Student',consent='yes')
    instructor.follow('/teaching/',-1)
    alternate=instructor.page.xpath('//main//a[contains(@href,"tab=reviews")]/@href')[0]
    instructor.open(alternate).submit('lms.grade',score='90',comment='Sufficient evidence.')
    instructor.submit('logout')
    business.follow('/business/')
    assert business.page.xpath('//button[@data-certificate]')
    business.submit('lms.previewInvites',emails='new@example.test',days='30')
    business.submit('lms.invite')
    assert 'new@example.test' in business.page.text_content()
    mentor=Session(base,'mentor','/admin')
    mentor.follow('/workspace/').submit('assessment',status='Approved',comment='Protocol approved.')
    admin.open('/admin/learning?tab=courses').submit('lms.course',idx=-1,title='Example course',summary='An example course.',mode='open')
    admin.submit('lms.lesson',title='Practice',body='Try this example.')
    admin.submit('lms.publish')
    assert 'Example course' in participant.open('/student').page.text_content()
    print('OK · local HTML, OTP, five roles, enrolment, quiz, grading, invitations, mentoring and publishing')

if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    base='http://127.0.0.1:'+str(port)
    server=subprocess.Popen(['node','scripts/demo.mjs'],cwd=ROOT,env=dict(os.environ,PORT=str(port),NODE_ENV='test'))
    try:
        for _ in range(60):
            try:
                with socket.create_connection(('127.0.0.1',port),.2):break
            except OSError:time.sleep(.1)
        journey(base)
    finally:
        server.terminate()
        server.wait(timeout=10)

