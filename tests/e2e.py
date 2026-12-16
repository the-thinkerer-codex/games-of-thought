import re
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
    # Home: wonder card, rooms, traffic picture, curiosities with a mocked Wikipedia
    g.goto(U+'#/mathematized'); g.wait_for_selector('.wonder'); check('home has a wonder card and rooms',g.locator('.room').count()>=10 and g.locator('.card').count()>=40)
    g.get_by_label('Search the questions').fill('jam'); check('search finds by hook and title',g.locator('.card').count()>=1); g.get_by_label('Search the questions').fill('')
    g.get_by_role('button',name='Why does traffic jam with no accident?').last.click(); g.wait_for_selector('svg[aria-label^="Space"]'); check('traffic space-time picture renders',g.locator('svg[aria-label^="Space"] rect').count()>20)
    def wk(route):
        route.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body='{"title":"Zipf\'s law","description":"Empirical law","extract":"A mocked extract about rank and frequency.","content_urls":{"desktop":{"page":"https://en.wikipedia.org/wiki/Zipf%27s_law"}}}')
    g.context.route('https://en.wikipedia.org/api/rest_v1/**',wk)
    g.goto(U+'#/mathematized/curiosities'); g.get_by_role('button',name="Zipf's law").click(); g.wait_for_selector('text=A mocked extract')
    check('curiosity shows licence and credit','CC BY-SA 4.0' in g.inner_text('main') and 'full history' in g.inner_text('main'))
    g.get_by_role('button',name='Model this').click(); g.wait_for_selector('text=Prompted by the Wikipedia article'); check('modelled curiosity keeps only title and link',"A mocked extract" not in g.inner_text('main'))
    import json as _j
    cand={"candidates":[{"question":"Why does the rank of a word predict how often it appears?","strange":"A few words do most of the work.","fromArticle":"Zipf's law","quantities":[{"name":"rank","unit":"1","role":"input"},{"name":"frequency","unit":"per million","role":"output"}],"modelType":"scaling law","estimate":"Frequency falls roughly as 1/rank.","homeCheck":"Count words on one page of any book.","uncertainty":"The exponent varies by language."}]}
    def gq(route): route.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=_j.dumps({"choices":[{"message":{"content":_j.dumps(cand)}}]}))
    g.context.route('https://api.groq.com/**',gq)
    g.evaluate("localStorage.setItem('got-groq-key','gsk_test')")
    g.goto(U+'#/mathematized/curiosities'); g.get_by_role('button',name="Zipf's law").click(); g.wait_for_selector('text=A mocked extract')
    g.get_by_role('button',name='Find questions').click(); g.wait_for_selector('text=Questions worth modelling')
    check('engine shows AI label and checklist','unverified' in g.inner_text('main') and '/6' in g.inner_text('main'))
    g.get_by_role('button',name='Begin this question').click(); g.wait_for_selector('text=Suggested by the curiosity engine')
    check('notebook seeded with question and labelled notes','rank of a word' in g.inner_text('main') or g.locator('textarea').filter(has_text='rank of a word').count()>=1)
    g.evaluate("localStorage.removeItem('got-groq-key')")
    g.goto(U+'#/mathematized/pylab?l=doubling'); g.wait_for_selector('textarea'); g.get_by_role('button',name='Run',exact=True).click(); g.wait_for_selector('pre[aria-label="Console output"]',timeout=60000)
    check('python lesson runs real Python','Days to pass a million: 20' in g.inner_text('main'))
    g.goto(U+'#/mathematized/pylab?l=cooling'); g.wait_for_selector('textarea'); g.get_by_role('button',name='Run',exact=True).click(); g.wait_for_selector('svg.plot',timeout=60000); check('simulate() result is plotted',g.locator('svg.plot path').count()>=1)
    g.locator('textarea').fill('print(1/0)'); g.get_by_role('button',name='Run',exact=True).click(); g.wait_for_selector('text=ZeroDivisionError',timeout=60000); check('python errors are shown plainly',True)
    g.goto(U+'#/mathematized'); g.get_by_role('button',name='Model something of your own').click(); g.get_by_text('5. Mathematise').click(); g.get_by_text('Formal model card, then Python').click()
    for n,v in [('State variables','T | C | 90'),('Parameters','k | 1/min | 0.07 | fit\nTroom | C | 20 | room'),('Equations','dT/dt = -k*(T - Troom)'),('Time step and number of steps','1 | 60')]: g.get_by_role('textbox',name=re.compile('^'+n)).fill(v)
    g.get_by_role('button',name='Make Python from my card').click(); g.get_by_role('button',name='Run',exact=True).click(); g.wait_for_selector('pre[aria-label="Console output"]',timeout=60000); check('model card becomes running Python','Final values' in g.locator('pre[aria-label="Console output"]').inner_text())
    g.get_by_role('textbox',name=re.compile('^Equations')).fill('dT/dt = -k*(T - Tx)'); g.get_by_role('button',name='Make Python from my card').click(); check('model card names what is undefined','Tx' in g.locator('[role=alert]').first.inner_text())
    # Guided path: traffic
    g.goto(U+'#/mathematized'); g.get_by_role('button',name=re.compile('^Why does traffic jam with no accident\?.*steps')).click(); g.wait_for_selector('text=The jam with no cause')
    nx=lambda: g.get_by_role('button',name=re.compile('Next')).click()
    check('path starts at step 1 and Next is open on a hook','Step 1 of 9' in g.inner_text('main')); nx()
    check('predict screen blocks Next until answered',g.get_by_role('button',name=re.compile('Next')).is_disabled()); g.get_by_role('radio',name='No, never').click(); nx()
    g.get_by_role('button',name='Lock in my guess').click(); g.wait_for_selector('text=the model gives'); check('guess is compared with the model','model gives' in g.inner_text('main')); nx()
    check('explore blocks Next until a jam is found',g.get_by_role('button',name=re.compile('Next')).is_disabled())
    g.get_by_role('slider',name=re.compile('Car density')).fill('0.4'); g.wait_for_selector('text=Found one'); check('explore goal detected with perfect drivers','Found one' in g.inner_text('main')); nx()
    g.get_by_role('radio',name=re.compile('A driver must have braked')).click(); check('wrong answer gets specific feedback','braking chance is 0' in g.inner_text('main')); check('Next stays locked after a wrong answer',g.get_by_role('button',name=re.compile('Next')).is_disabled())
    g.get_by_role('radio',name=re.compile('Cars are too close')).click(); check('right answer recalls the earlier prediction','Your earlier prediction' in g.inner_text('main') and 'No, never' in g.inner_text('main')); nx()
    g.get_by_role('radio',name=re.compile('Backward')).click(); nx()
    g.get_by_role('button',name='Lock in my guess').click(); g.wait_for_selector('text=the model gives'); nx()
    g.get_by_role('textbox',name=re.compile('Your answer')).fill('0.05'); g.get_by_role('button',name='Check').click(); check('number feedback is specific','Jams already appear' in g.inner_text('main') or 'cars still all run' in g.inner_text('main') or 'Try' in g.inner_text('main'))
    g.get_by_role('textbox',name=re.compile('Your answer')).fill('0.17'); g.get_by_role('button',name='Check').click(); g.wait_for_selector('text=1 / (top speed + 1)'); nx()
    g.get_by_role('button',name='Check my code').click(); check('blanks are refused before running','blanks' in g.inner_text('main'))
    g.get_by_role('textbox',name='Your code').fill('def next_speed(v, gap, vmax):\n    return min(v + 1, vmax, gap)\n\ndef critical_density(vmax):\n    return 1 / (vmax + 1)\n'); g.get_by_role('button',name='Check my code').click(); g.wait_for_selector('text=All checks pass',timeout=60000); check('code is graded by real Python','All checks pass' in g.inner_text('main')); g.get_by_role('button',name='Finish').click()
    check('path finishes with a summary','You have modelled it' in g.inner_text('main'))
    g.wait_for_selector('text=Saved on this device'); g.reload(); g.wait_for_selector('text=You have modelled it'); check('path progress survives a reload',True)
    # Psychodrama v2: book, reading, profile, primer
    g.goto(U+'#/psychodrama'); g.set_input_files('input[type=file]','tests/fixtures/unsigned-letter.txt'); g.wait_for_selector('text=Check what was found')
    check('upload reads title, author and chapters','3 sections found' in g.inner_text('main') and g.get_by_label('Title').input_value()=='The Unsigned Letter' and g.get_by_label('Author').input_value()=='A. Test Fixture')
    g.get_by_role('button',name='Add to library').click(); g.get_by_role('link',name=re.compile('The Unsigned Letter A. Test')).click(); g.get_by_role('button',name=re.compile('^CHAPTER II\\.')).click(); g.wait_for_selector('text=Passage 1 of')
    check('reader strips the Gutenberg licence','PROJECT GUTENBERG' not in g.inner_text('main').upper().replace('TEXT FROM PROJECT GUTENBERG','').replace('PASSAGE TEXT FROM PROJECT GUTENBERG','') )
    check('lock is blocked until the reading is grounded',g.get_by_role('button',name='Lock my reading').is_disabled())
    g.locator('span.sent').nth(2).click(); g.get_by_label('Who is being moved?').fill('Anselm'); g.get_by_placeholder(re.compile('Search ingredients')).fill('anger'); g.get_by_role('button',name='Anger',exact=True).click()
    check('lock opens once character, ingredient and evidence are set',g.get_by_role('button',name='Lock my reading').is_enabled()); g.get_by_role('button',name='Lock my reading').click(); g.wait_for_selector('text=Check the cues')
    g.get_by_label('What in the passage cuts against your reading?').fill('He does not strike the Baron.'); g.get_by_role('button',name='Next passage').click(); g.wait_for_selector('text=Passage 2 of')
    g.locator('span.sent').nth(0).click(); g.get_by_label('Who is being moved?').fill('Temp'); g.get_by_role('button',name='Delete my reading of this passage').click(); check('a single passage reading can be deleted',g.get_by_label('Who is being moved?').input_value()=='' and g.locator('span.sent[aria-checked=true]').count()==0)
    g.goto(U+'#/psychodrama'); g.get_by_role('link',name=re.compile('The Unsigned Letter A. Test')).click(); g.get_by_role('link',name='Character profiles').click(); g.wait_for_selector('text=1 locked reading')
    check('profile shows the character and ingredient','Anselm' in g.inner_text('main') and 'Anger' in g.inner_text('main'))
    g.goto(U+'#/psychodrama/guide'); check('guide lists the groups and the preprint caveat','Cooperation' in g.inner_text('main') and '44 ingredients' in g.inner_text('main'))
    g.goto(U+'#/psychodrama/guide'); g.get_by_role('tab',name='What is missing').click(); check('learn page names the reported ingredients','Affiliation' in g.inner_text('main') and 'Parental investment' in g.inner_text('main')); g.get_by_role('tab',name='How to read').click(); check('learn page has a worked example','Anselm' in g.inner_text('main'))
    g.goto(U+'#/psychodrama'); g.get_by_role('button',name=re.compile('^Delete The Unsigned Letter')).click(); g.wait_for_timeout(500); check('a whole reading session can be deleted from the list','Unsigned Letter: CHAPTER' not in g.inner_text('main'))
    g.reload(); g.wait_for_selector('text=Test Fixture'); check('deletion persists after reload','Unsigned Letter: CHAPTER' not in g.inner_text('main'))
    g.goto(U+'#/psychodrama'); g.get_by_role('button',name=re.compile('Practise first')).click(); g.wait_for_selector('text=Example 1 of'); g.get_by_role('button',name='Hunger',exact=True).click(); g.get_by_role('button',name='Check',exact=True).click(); g.wait_for_selector('text=main ingredient I see'); check('primer grades with an explanation','empty pantry' in g.inner_text('main'))
    g.goto(U+'#/psychodrama'); g.wait_for_selector('text=Test Fixture'); check('library keeps the book after navigation','unsigned letter' in g.inner_text('main').lower())
    g.goto(U+'#/mathematized/network'); g.wait_for_selector('text=Angular momentum'); check('network lists concepts','Angular momentum' in g.inner_text('main'))
    # Psychodrama
    g.goto(U+'#/psychodrama'); g.get_by_text('Earlier case studies').click(); g.get_by_role('button',name='Eveline').click(); g.get_by_role('button',name='Continue: First').click(); g.get_by_label('Your first interpretation').fill('my-first-view')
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
    bk=d.value.path(); data=json.loads(open(bk).read()); check('backup has records and words',len(data['encounters'])>=7 and len(data['words'])==4 and len(data['docs'])==2 and any(x.get('kind')=='book' for x in data['docs']))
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
        q.goto(U+'#/'+hash_)
        if hash_=='psychodrama': q.get_by_text('Earlier case studies').click()
        q.get_by_role('button',name=find).first.click()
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
