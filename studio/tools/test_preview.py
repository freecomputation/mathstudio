"""Run against the local preview or its standalone build. Requires Python Playwright and Chromium."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
target=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'preview/index.html'
sizes=[(1200,800),(390,844),(320,568),(844,390),(768,1024),(1440,900)]
answers=[1,0,2,0,1,2,0,2,1,2,0,1]
with sync_playwright() as driver:
    b=driver.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    for w,h in sizes:
        phone=w<900
        pg=b.new_page(viewport={'width':w,'height':h}, has_touch=phone, reduced_motion='reduce')
        pg.set_default_timeout(3500)
        errors=[]
        pg.on('pageerror',lambda e: errors.append(str(e)))
        pg.on('requestfailed',lambda r: errors.append('missing '+r.url[:60]))
        pg.goto(target.as_uri())
        pg.evaluate('document.fonts.ready')
        def check(where):
            assert not errors,errors
            issues=pg.evaluate("""()=>{
              const bad=[];
              if (document.documentElement.scrollWidth > innerWidth+1) bad.push('page width');
              for (const el of document.querySelectorAll('#tools button,#stage button:not(.figure),.question,h1,.readout')){
                if(el.scrollWidth>el.clientWidth+2)bad.push('width '+el.textContent+' '+el.scrollWidth+' > '+el.clientWidth);
                if(el.scrollHeight>el.clientHeight+3)bad.push('height '+el.textContent+' '+el.scrollHeight+' > '+el.clientHeight);
              }
              for(const im of document.images) if(im.complete&&!im.naturalWidth) bad.push('missing image');
              return bad;
            }""")
            assert not issues, (w, where, issues)
        def act(name,scope=''):
            el=pg.locator(scope+'[data-action="'+name+'"]').first
            if phone: el.tap()
            else: el.click()
        def press(key): pg.keyboard.press(key)
        check('campus')
        act('resume','#entry ')
        assert pg.locator('.board h1').inner_text()=='Counting Apples'
        act('book','#tools ')
        check('book')
        act('lesson-2','.folio ')
        act('zoom')
        assert pg.locator('#panel svg').count()==1
        press('Escape')
        act('calc','#tools ')
        for key in ['8','/','2','Enter']:press(key)
        assert pg.locator('.calc output').inner_text().strip()=='4'
        press('Escape')
        pg.locator('button[data-menu="Lessons"]').click()
        act('lesson-0','.dropdown ')
        for i,answer in enumerate(answers):
            assert pg.locator('.readout').inner_text()==f'Lesson {i+1} of 12', (i,pg.locator(".readout").inner_text())
            check('lesson '+str(i))
            if i==0:
                act('answer-2')
                assert pg.locator('.prof.think').count()==1
                act('hint','#tools ')
                assert pg.locator('.prof.guide').count()==1
            if phone: act('answer-'+str(answer))
            else: press(str(answer+1))
            assert pg.locator('.prof.win').count()==1
            if i%2==1:
                assert pg.locator('#caption').inner_text()=='Trophy earned!'
                act('dismiss','#panel .row ')
            act('next','#tools ')
        assert pg.locator('#caption').inner_text()=='All twelve solved!'
        act('cabinet','#contents ')
        assert pg.locator('.earned').count()==6
        check('cabinet')
        act('award-1')
        act('lesson-2','#panel ')
        assert pg.locator('.board h1').inner_text()=='Fun with Fractions'
        pg.reload()
        act('book','#tools ')
        assert pg.locator('.done').count()==12
        check('finished book')
        pg.locator('button[data-menu="File"]').click()
        act('reset','.dropdown ')
        act('clear','#panel ')
        assert pg.locator('.readout').inner_text()=='Welcome!'
        assert not errors, errors
        print(w,h,'interaction pass',flush=True)
        pg.close()
    b.close()
