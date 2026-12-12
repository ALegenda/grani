from playwright.sync_api import sync_playwright
import sys,time
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 for w,h in [(1440,900),(390,844)]:
  errs=[]
  t=b.new_page(viewport={'width':w,'height':h},has_touch=w<450,reduced_motion='reduce')
  t.on('pageerror',lambda e:errs.append(e.stack))
  t.on('response',lambda r:errs.append((r.status,r.url)) if r.status>=400 else None)
  t.set_default_timeout(10000)
  t.goto(url)
  t.wait_for_selector('.stone')
  def hit(s): t.locator('[data-action="'+s+'"]').first.click()
  def setopt(s,x):
   t.locator('[data-opt="'+s+'"]').evaluate('(e,x)=>{e.value=x;e.dispatchEvent(new Event("input",{bubbles:true}))}',str(x))
  def txt(s):return t.locator(s).first.inner_text()
  def layout():
   assert t.evaluate('document.documentElement.scrollWidth <= innerWidth'),t.evaluate('document.documentElement.scrollWidth')
  layout()
  for i in range(6):
   hit('select:'+str(i));assert len(t.locator('.stone.active').all())==1
   title=txt('h1');hit('dope');assert title!=txt('h1'),title;hit('undo');assert title==txt('h1');layout()
  print(w,'switching, composition & undo',errs,flush=True)
  hit('select:0');hit('edit');t.locator('.scroll-list button').last.click()
  if w>900:hit('angle')
  hit('remove');assert 'Пустой узел' in txt('.editor');hit('set:Al');assert txt('h1')=='Гошенит'
  hit('set:Cr');assert txt('h1')=='Изумруд'
  hit('finishEdit');hit('hide:O');hit('hide:O');hit('focus:Si');hit('focus:Si')
  hit('in');hit('out');hit('expand');hit('expand')
  for k in [1,2,3,0]:hit('proj');hit('view:'+str(k))
  hit('layers');setopt('depth',.56);setopt('spread',1.2);hit('dismiss')
  hit('look');t.locator('[data-opt=cell]').click();hit('dismiss');hit('resetView')
  hit('spin');t.wait_for_timeout(100);hit('spin')
  hit('mode:light');setopt('wavelength',484);assert txt('#wave')=='484 нм'
  hit('dope');hit('dope')
  hit('mode:cut');hit('finish');hit('finish');hit('dope')
  hit('mode:lattice')
  print(w,'atom editor, projections, spectra and cutting',errs,flush=True)
  hit('growth')
  for i in range(6):
   hit('select:'+str(i))
   for j in [1,2,3]:hit('step:'+str(j))
   assert 'Этап 4' in txt('#readout')
   layout()
  hit('restart');hit('play');t.wait_for_timeout(320);assert float(t.locator('[data-opt=growth]').input_value())>0
  hit('diagnose')
  for i,k in enumerate([1,2,0,2]):
   hit('verdict:'+str(k))
   if i!=3:hit('caseNext')
  hit('close')
  hit('changes')
  for i in range(4):
   if w>900:hit('route:'+str(i))
   else:hit('select:'+str([0,1,2,4][i]))
   hit('jump:1');hit('jump:2');layout()
  hit('replay');hit('animate');t.wait_for_timeout(300)
  assert float(t.locator('[data-opt=demo]').input_value())>0
  hit('animate')
  print(w,'growth, microscope and experiments',errs,flush=True)
  hit('lab');hit('help');t.locator('article [data-action=science]').click();hit('close')
  hit('guide');t.locator('select').select_option('1');hit('close')
  hit('compare');t.locator('select').first.select_option('2');t.locator('select').last.select_option('3')
  assert 'корунда' in txt('article').lower();hit('close')
  hit('quiz')
  for k in [1,0,2,1,2]:hit('answer:'+str(k));hit('continue')
  assert '5 из 5' in txt('#modalTitle')
  hit('close')
  print(w,'dialogs, quiz & comparison',errs,flush=True)
  assert not errs
  t.close()
 b.close()
