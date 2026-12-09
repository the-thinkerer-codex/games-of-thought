"""Browser checks against the production build. Run: npm run preview, then python3 tests/e2e.py"""
import json, sys, pathlib, tempfile
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; ok=[]; errors=[]
def check(n,c): ok.append((n,bool(c))); print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1280,'height':850},accept_downloads=True); g=ctx.new_page()
    g.on('pageerror',lambda e:errors.append(str(e))); g.on('console',lambda m:m.type=='error' and errors.append(m.text)); g.on('dialog',lambda d:d.accept())
    g.goto(U); g.wait_for_selector('.arcade li'); check('arcade lists six rooms',g.locator('.arcade li').count()==6)
    g.evaluate('navigator.serviceWorker.ready'); g.screenshot(path='/tmp/home.png',full_page=True)
    # Wordiverse
    g.goto(U+'#/wordiverse/vocabulary'); f=pathlib.Path(tempfile.mkdtemp())/'v.txt'; f.write_text('#separator:tab\n#tags column:3\nzephyr\ta gentle wind\tweather\nlimpid\tclear\tstyle\n')
    g.set_input_files('input[type=file]',str(f)); g.get_by_role('button',name='Import',exact=True).click(); g.wait_for_selector('text=Imported 2')
    g.get_by_label('Search vocabulary').fill('zeph'); check('vocabulary import and search',g.locator('.rows li').count()==1)
    g.goto(U+'#/wordiverse'); g.wait_for_selector('text=your 2 words'); g.get_by_role('button',name='New poem challenge').click()
    g.get_by_label('Your poem').fill('The zephyr waits, the zephyr turns.'); g.get_by_role('button',name='Submit this version').click(); g.wait_for_selector('text=Version 1')
    g.get_by_role('button',name='Keep in Archive of Wonder').click(); g.wait_for_selector('text=Saved on this device'); w=g.url
    g.reload(); check('writing persists after reload',g.get_by_label('Your poem').input_value().startswith('The zephyr'))
    g.get_by_label('Your poem').fill('typed then left at once'); g.goto(U+'#/'); g.wait_for_timeout(300); g.goto(w)
    check('draft flushed on leaving',g.get_by_label('Your poem').input_value()=='typed then left at once')
    # Anki reversed-card export: Front only
    g.goto(U+'#/wordiverse/vocabulary'); f2=pathlib.Path(tempfile.mkdtemp())/'anki.txt'
    f2.write_text('#separator:tab\n#html:true\n#tags column:3\nobdurate\tstubbornly refusing to change\tbabel\nstubbornly refusing to cha\tobdurate\tbabel\nsagacious\t<div>having keen judgment</div>\tbabel\nhaving keen judgment\tsagacious\tbabel\n\t\t\n')
    g.set_input_files('input[type=file]',str(f2)); g.wait_for_selector('text=will be imported'); check('anki preview counts fronts only','2</b> words' in g.inner_html('main') or '<b>2</b>' in g.inner_html('main'))
    g.get_by_role('button',name='Import',exact=True).click(); g.wait_for_selector('text=Imported 2 words')
    g.get_by_label('Search vocabulary').fill('stubbornly refusing to cha'); check('reversed fronts were not imported as words',g.locator('.rows li').count()==1 and 'obdurate' in g.inner_text('.rows li'))
    # Maths
    g.goto(U+'#/mathematized'); g.get_by_role('button',name='Why do queues explode?').click(); g.get_by_text('4. Understand the physics').click(); g.get_by_text('5. Mathematise').click(); check('treatment gated',g.get_by_text('One possible treatment').count()==0)
    g.get_by_label('Variables and units').fill('lambda, mu'); g.get_by_label('Assumptions').fill('random'); g.get_by_text('Understand the physics').click() if False else None; check('treatment opens',g.get_by_text('One possible treatment').count()==1)
    s=g.locator('input[type=range]').first; s.fill('0.95'); g.get_by_role('button',name='Keep in Archive').click(); g.wait_for_timeout(500); g.reload(); g.wait_for_selector('input[type=range]'); check('parameters persist',g.locator('input[type=range]').first.input_value()=='0.95')
    for k in ['Why do queues explode?','How does an idea travel?','What makes a network robust?','A small difference','The suspicious coincidence','Does a heavier child swing faster?','Why doesn’t a thrown crumpled paper follow a parabola?','How does pulling in your arms make you spin faster?','Why does a spinning top not fall over?','Could a voice break a wine glass?','Why do two sets of ripples leave lines of calm water?','Why do two nearly equal notes make a slow wobble?','Why does a hot road look wet in the distance?','Why is the rainbow always at the same angle?','Why does coffee cool fastest at the start?','How does the smell of baking cross the house?','Why does a siren’s pitch drop as it passes?']:
        g.goto(U+'#/mathematized'); g.get_by_role('button',name=k).first.click(); g.wait_for_selector('svg.plot'); check('simulation renders: '+k,'NaN' not in g.inner_text('main'))
    g.goto(U+'#/mathematized/sources'); check('registry lists tiers and licence limits','Tier 3' in g.inner_text('main') and 'HyperPhysics' in g.inner_text('main'))
    dp=pathlib.Path(tempfile.mkdtemp())/'notes.md'; dp.write_text('# Intro\nsome text here\n# Waves\nthe zorblax effect is here\n')
    g.set_input_files('input[type=file]',str(dp)); g.get_by_label('I may lawfully use').check(); g.get_by_role('button',name='Add document').click(); g.wait_for_selector('text=sections found')
    g.get_by_label('Search your documents').fill('zorblax'); check('document search finds section','Waves' in g.inner_text('main'))
    g.goto(U+'#/mathematized/network'); check('network lists concepts','Angular momentum' in g.inner_text('main'))
    # Psychodrama
    g.goto(U+'#/psychodrama'); g.get_by_role('button',name='Eveline').click(); g.get_by_role('button',name='Continue: First').click(); g.get_by_label('Your first interpretation').fill('my-first-view')
    for i in range(5): g.locator('button.primary',has_text='Continue:').click()
    check('seven stages with reconsideration',g.locator('main h2').count()>=7 and g.locator('blockquote',has_text='my-first-view').count()==1)
    g.get_by_role('button',name='Keep in Archive').click(); g.wait_for_timeout(400)
    # SeeSaw
    for t in ['The shelves','One among many','Two lines','Two centres','The unseen shape','The turning cube']:
        g.goto(U+'#/seesaw'); g.get_by_role('button',name=t).first.click(); g.wait_for_selector('.stage svg')
    g.locator('.stage').click(position={'x':100,'y':80}); g.get_by_label('Note 1').fill('an edge'); g.get_by_role('button',name='Keep in Archive').click(); g.wait_for_timeout(500); g.reload(); check('annotation persists',g.get_by_label('Note 1').input_value()=='an edge'); g.screenshot(path='/tmp/see.png')
    from PIL import Image
    ip=str(f.parent/'i.png'); Image.new('RGB',(900,600),'teal').save(ip); g.goto(U+'#/seesaw'); g.set_input_files('input[type=file]',ip); g.wait_for_selector('.stage img'); g.get_by_label('First impression').fill('teal'); g.get_by_role('button',name='Keep in Archive').click(); g.wait_for_timeout(500); g.reload(); g.wait_for_selector('.stage img'); check('uploaded image persists',True)
    # Lingo
    g.goto(U+'#/lingo'); g.get_by_role('button',name='deserve').click(); g.get_by_label('What does this word assume').fill('a debt'); g.get_by_role('button',name='Keep in Archive').click(); g.wait_for_timeout(400); g.screenshot(path='/tmp/lingo.png',full_page=True)
    g.goto(U+'#/lingo'); g.get_by_label('A word of your own').fill('leisure'); g.get_by_role('button',name='Investigate it').click(); g.get_by_label('Documented history').fill('x'); g.get_by_role('button',name='Keep in Archive').click(); g.wait_for_timeout(400)
    # Archive
    g.goto(U+'#/archive'); g.wait_for_selector('.rows li'); n=g.locator('.rows li').count(); check(f'archive holds every game ({n})',n>=7)
    g.get_by_label('Search the archive').fill('a debt'); check('archive search',g.locator('.rows li').count()==1)
    g.get_by_label('Search the archive').fill(''); g.get_by_label('Filter by game').select_option('seesaw'); check('archive filter',g.locator('.rows li').count()==2); g.get_by_label('Filter by game').select_option('')
    with g.expect_download() as d: g.get_by_role('button',name='Full backup').click()
    bk=d.value.path(); data=json.loads(open(bk).read()); check('backup has records and words',len(data['encounters'])>=7 and len(data['words'])==4 and len(data['docs'])==1)
    fresh=b.new_context().new_page(); fresh.goto(U+'#/archive'); r=f.parent/'b.json'; r.write_text(json.dumps(data)); fresh.set_input_files('input[type=file]',str(r)); fresh.wait_for_selector('text=Added'); check('restore into empty browser',fresh.locator('.rows li').count()==n)
    # Companion, against a stand-in for Groq
    sent=[]; status=[200]
    def fake(route):
        body=route.request.post_data_json; sent.append((body,route.request.headers.get('authorization')))
        content=json.dumps({'theme':'salt','form':'two couplets','constraint':'Do not rhyme.'}) if body.get('response_format') else 'STAND-IN REPLY'
        route.fulfill(status=status[0],content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({'choices':[{'message':{'content':content}}]}))
    a=b.new_context(service_workers='block'); a.route('https://api.groq.com/**',fake); q=a.new_page(); q.on('pageerror',lambda e:errors.append(str(e)))
    q.goto(U+'#/settings'); q.get_by_label('Groq API key').fill('test-key'); q.get_by_role('button',name='Test connection').click(); q.wait_for_selector('text=Connection works'); check('settings: key saved and used',sent[-1][1]=='Bearer test-key')
    q.goto(U+'#/wordiverse/devices'); q.get_by_text('Zeugma',exact=True).first.click(); q.get_by_role('button',name='Write a poem with zeugma').click(); check('device studio starts a poem',q.get_by_text('one concrete and one abstract').count()==1)
    q.goto(U+'#/wordiverse'); q.get_by_role('button',name='Invent one with AI').click(); q.wait_for_selector('text=on salt'); check('AI-invented challenge',True)
    q.get_by_label('Your poem').fill('my own line'); q.get_by_role('button',name='Critique my poem').click(); q.wait_for_selector('.reply'); q.wait_for_timeout(600); q.reload(); q.wait_for_selector('.reply')
    check('reply stored beside untouched poem',q.get_by_label('Your poem').input_value()=='my own line')
    status[0]=429; q.get_by_role('button',name='Critique my poem').click(); q.wait_for_selector('text=Free-tier limit'); check('rate limit explained',q.locator('.reply').count()==1); status[0]=200
    for hash_,btn,find in [('mathematized','Explain the physics','Why do queues explode?'),('psychodrama','Argue against me','Eveline'),('lingo','Discuss this word','deserve'),('seesaw','What might I have missed?','Two lines')]:
        q.goto(U+'#/'+hash_); q.get_by_role('button',name=find).first.click()
        if hash_=='psychodrama':
            for i in range(6): q.locator('button.primary',has_text='Continue:').click()
        q.get_by_role('button',name=btn).click(); q.wait_for_selector('.reply'); check('companion in '+hash_,True)
    msg=sent[-1][0]; check('SeeSaw sends picture to vision model',msg['model']=='qwen/qwen3.8-27b' and msg['messages'][1]['content'][1]['image_url']['url'].startswith('data:image/jpeg'))
    q.get_by_role('button',name='Keep in Archive').click(); q.goto(U+'#/archive')
    with q.expect_download() as d2: q.get_by_role('button',name='Full backup').click()
    check('key never in backup','test-key' not in open(d2.value.path()).read())
    q.goto(U+'#/wordiverse/recall'); q.get_by_role('button',name='Reveal').click(); q.get_by_role('button',name='Not yet').click(); q.wait_for_selector('text=escaped you'); check('recall feeds a poem',True)
    # Offline
    g.goto(U); g.reload(); ctx.set_offline(True); g.reload(); g.wait_for_selector('.arcade li')
    for s in ['wordiverse','mathematized','psychodrama','seesaw','lingo','archive']:
        g.goto(U+'#/'+s); g.reload(); g.wait_for_selector('main h1'); check('offline: '+s,'failed to load' not in g.inner_text('main'))
    ctx.set_offline(False)
    cdp=ctx.new_cdp_session(g); ie=cdp.send('Page.getInstallabilityErrors'); print('installability',ie)
    m=ctx.new_page(); m.set_viewport_size({'width':360,'height':740})
    for r_ in ['','wordiverse','wordiverse/vocabulary','wordiverse/devices','wordiverse/recall','settings','mathematized','psychodrama','seesaw','lingo','archive',w.split('#/')[1]]:
        m.goto(U+'#/'+r_); m.wait_for_selector('main h1'); m.wait_for_timeout(200); check('no overflow at 360px: '+r_[:20],m.evaluate('document.documentElement.scrollWidth<=360'))
    m.goto(U); m.wait_for_selector('.arcade'); m.screenshot(path='/tmp/mobile.png')
    check('no console errors',not errors); print(errors[:5])
print(sum(c for _,c in ok),'/',len(ok)); sys.exit(0 if all(c for _,c in ok) else 1)
