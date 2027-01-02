"""Browser regression: earned medals use only horizontal space.
Run python patch_game.py && python make-test-build.py, then this test.
Uses mock.html; no live signaling or internet is needed.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).resolve().parent)
SET_PERKS = """n=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);
G.players[0].hand=cards.filter(c=>c.type==='distance').slice(0,7);
G.boards.forEach((b,i)=>{
 b.km=125;b.battle=cards.find(c=>c.key==='greenLight');
 b.speed=cards.find(c=>c.key==='speedLimit');
 b.safeties=i===0?keys.slice(0,n).map((k,j)=>({key:k,title:SAFETY_UI[k].name,coupFourre:j===3})):[];
});renderAll()}"""
GEOMETRY = """()=>{const r=e=>e.getBoundingClientRect(),inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
const z=document.querySelector('.player-zone'),cards=[...z.querySelectorAll('.mini-card')],perks=[...z.querySelectorAll('.safety-protection')];
return {height:cards.map(x=>r(x).height),width:cards.map(x=>r(x).width),
hand:r(document.querySelector('#handCards .card')).height,
right:perks.every(x=>r(x).left>=r(cards[1]).right-1),
inside:[...document.querySelectorAll('.mini-card,.safety-protection,.pile-label')].filter(x=>x.getClientRects().length).every(x=>inside(r(x),r(x.closest('.player-zone')))),
square:perks.every(x=>Math.abs(r(x).height-r(x).width)<1&&r(x).width>=12),
count:perks.length};
}"""
CASES=[(1920,1080,False,'2'),(1920,1080,False,'4'),(1366,1024,True,'2'),(1366,1024,True,'4'),(1180,820,True,'3'),(932,430,True,'2'),(844,390,True,'4'),(667,220,True,'4')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h,touch,mode in CASES:
        c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,reduced_motion='reduce')
        page=c.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(Path('mock.html').read_text(),wait_until='load')
        page.select_option('#modeSelect',mode)
        page.evaluate('chooseOpeningSeat=()=>0')
        page.click('#startBtn')
        page.wait_for_function('G&&canLocalAct()')
        base=None
        for n in range(5):
            page.evaluate(SET_PERKS,n)
            page.wait_for_timeout(250)
            g=page.evaluate(GEOMETRY)
            print(w,h,mode,n,g,flush=True)
            assert g['inside'] and g['right'] and g['square'] and g['count']==n and not errors,g
            if base is None:
                base=g
            else:
                assert max(abs(a-b) for a,b in zip(g['height'],base['height']))<=1,g
                assert abs(g['hand']-base['hand'])<=1,g
                assert all(a<b for a,b in zip(g['width'],base['width'])),g
        page.locator('.player-zone').first.locator('[data-safety="flyingAce"]').click()
        assert page.locator('#perkInspector').is_visible()
        assert page.locator('#perkInspectorName').inner_text()=='Driving Ace'
        page.locator('#perkInspectorClose').click()
        c.close()
    b.close()
print('PASS horizontal perk geometry, fixed height, and inspection')
