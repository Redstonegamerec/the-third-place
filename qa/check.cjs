/* Install Playwright separately and set CHROME_PATH if using a system Chrome. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL || 'http://127.0.0.1:4173';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || undefined});
 try {
 const context=await browser.newContext({timezoneId:'America/Los_Angeles'});
 const page=await context.newPage();
 const errors=[],failed=[],unfit=[],issues=[];
 page.on('console',msg=>{if(msg.type()==='error' && !(msg.location().url.endsWith('/missing-qa/') && msg.text().includes('404'))) errors.push(msg.text());});
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('response',res=>{if(res.status()>=400 && res.request().resourceType()!=='document')failed.push(res.url());});
 const paths=['/','/menu/','/workroom/','/book/','/visit/','/privacy/','/owner/','/missing-qa/'];
 function url(path){return base+path;}
 async function fits(label){const result=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);if(result[0]>result[1])unfit.push([label,...result]);}
 const titles=new Set(),descriptions=new Set();
 for(const width of [320,375,390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of paths){
   const res=await page.goto(url(path));
   assert.equal(res.status(),path===paths.at(-1)?404:200);
   await page.evaluate(()=>document.fonts.ready);
   await page.locator('footer').scrollIntoViewIfNeeded();
   await fits(path+' '+width);
   assert.equal(await page.locator('[data-year]').innerText(),String(new Date().getFullYear()));
   titles.add(await page.title());
   descriptions.add(await page.locator('meta[name=description]').getAttribute('content'));
   if(width<800){
    await page.locator('.toggle').click();
    assert.equal(await page.locator('.toggle').getAttribute('aria-expanded'),'true');
    await fits(path+' open '+width);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.toggle').getAttribute('aria-expanded'),'false');
    assert(await page.locator('.toggle').evaluate(el=>el===document.activeElement));
   }
   if(path==='/book/'){
    await page.getByText('Review booking',{exact:true}).click();
    assert.match(await page.locator('#notice').innerText(),/Choose a seat/);
    await fits('booking error '+width);
    if(width<800){
     await page.locator('.toggle').click();
     await fits('booking error and open menu '+width);
     await page.keyboard.press('Escape');
    }
   }
  }
 }
 assert.equal(titles.size,8);assert.equal(descriptions.size,8);
 for(const path of paths){
  await page.goto(url(path));
  const links=await page.locator('a').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
  for(const [i,href] of links.entries()){
   await page.goto(url(path));
   const anchor=page.locator('a').nth(i);
   if(href==='#main'){await page.keyboard.press('Tab');await page.keyboard.press('Enter');}else{await anchor.click();}
   assert.equal(page.url(),new URL(href,url(path)).href);
  }
 }
 await page.goto(url('/book/?seat=shared'));
 assert.equal(await page.locator('#seat').inputValue(),'shared');
 const date=new Date(Date.now()+86400000*2).toISOString().slice(0,10);
 async function choose(p){
  await p.locator('#day').fill(date);
  await p.locator('#session').selectOption('09:00');
  await p.getByText('Review booking',{exact:true}).click();
  assert.match(await p.locator('#review').innerText(),/₹180/);
 }
 await choose(page);
 const tab=await context.newPage();await tab.goto(url('/book/?seat=shared'));await choose(tab);
 await page.getByText('Confirm booking',{exact:true}).click();
 await page.getByText('Booking confirmed and saved on this device.').waitFor();
 await tab.getByText('Confirm booking',{exact:true}).click();
 await tab.getByText('That seat is already booked for this session. Choose another.').waitFor();
 await page.reload();assert.match(await page.locator('#saved article').innerText(),/Shared table/);
 await page.locator('#day').fill(date);
 assert(await page.locator('#session option[value="09:00"]').isDisabled());
 await page.getByText('Cancel booking',{exact:true}).click();
 await page.getByText('No bookings saved on this device.').waitFor();
 assert(!(await page.locator('#session option[value="09:00"]').isDisabled()));
 await page.reload();await page.getByText('No bookings saved on this device.').waitFor();
 await page.clock.install({time:new Date('2027-02-02T03:29:00Z')});
 await page.goto(url('/book/?seat=quiet'));await page.locator('#day').fill('2027-02-02');
 await page.locator('#session').selectOption('09:00');await page.getByText('Review booking',{exact:true}).click();
 await page.clock.fastForward(120000);await page.getByText('Confirm booking',{exact:true}).click();
 await page.getByText('This session has started. Choose another session.').waitFor();
 await page.getByText('No bookings saved on this device.').waitFor();
 await page.locator('#session').selectOption('12:00');await page.getByText('Review booking',{exact:true}).click();
 await page.evaluate(()=>{IDBObjectStore.prototype.add=function(){throw new DOMException('Full','QuotaExceededError');};});
 await page.getByText('Confirm booking',{exact:true}).click();
 await page.getByText('Booking could not be saved. Check browser storage and try again.').waitFor();
 await page.getByText('No bookings saved on this device.').waitFor();
 // Inspect recovery, navigation and document semantics in the first working version.
 await page.goto(url('/book/'));await page.getByText('Review booking',{exact:true}).click();
 if(!await page.locator('[aria-invalid="true"]').count())issues.push('Missing-field errors do not identify invalid controls.');
 await page.goto(url('/book/'));
 if(!await page.locator('header a[aria-current=page]').count())issues.push('Booking has no current-page indication in navigation.');
 await page.goto(url('/menu/'));await page.locator('a[href="#bakery"]').click();
 if(!await page.locator('#bakery h3').count())throw Error('Category missing');
 await page.goto(url('/book/?seat=quiet'));await page.locator('#day').fill('2027-02-02');await page.locator('#session').selectOption('12:00');await page.getByText('Review booking',{exact:true}).click();
 const edit=page.locator('#review').getByRole('button',{name:'Edit selection'});
 if(!await edit.count())issues.push('Review has no keyboard shortcut to return to seat selection.');
 else {await edit.focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'seat');assert.equal(await page.locator('#review button').count(),0);}
 await page.goto(url('/book/'));if(!(await page.locator('#session').isDisabled()))issues.push('An empty session selector is enabled before the user chooses a date or seat.');
 await page.goto(url('/book/'));await page.locator('#day').fill('2020-01-01');await page.getByText('Review booking',{exact:true}).click();if(!/past|future|today/i.test(await page.locator('#notice').innerText()))issues.push('Typing a past date gets a generic missing-fields message.');
 await page.goto(url('/workroom/'));
 await page.getByRole('link',{name:'Book a quiet desk'}).click();
 assert.equal(await page.locator('#seat').inputValue(),'quiet');
 await page.goto(url('/workroom/'));await page.getByRole('link',{name:'Book a shared seat'}).click();
 assert.equal(await page.locator('#seat').inputValue(),'shared');
 await page.goto(url('/menu/'));
 assert.equal(await page.locator('.category').count(),5);
 assert.equal(await page.locator('.category .rows li').count(),27);
 for(const motion of ['no-preference','reduce']) {
  await page.emulateMedia({reducedMotion:motion});
  await page.reload();
  assert.equal(await page.locator('.pagehead').evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.setViewportSize({width:375,height:812});
  await page.locator('.toggle').click();
  const animation=await page.locator('#navigation').evaluate(el=>getComputedStyle(el).animationName);
  assert.equal(animation,'none');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),motion==='reduce'?'auto':'smooth');
  await page.keyboard.press('Escape');
  await page.locator('#menu-category').selectOption('food');
  await page.locator('#menu-category').selectOption('bakery');
  await page.waitForFunction(()=>location.hash==='#bakery' && document.querySelector('#menu-category').value==='bakery');
  await page.goBack();
  await page.waitForFunction(()=>location.hash==='#food');
  assert(await page.locator('#food').isVisible());
 }
 for(const width of [320,375,390,768,1440]){
  await page.setViewportSize({width,height:812});
  await page.goto(url('/'));
  const hero=page.locator('.home-photo img');
  await hero.evaluate(img=>img.decode());
  assert((await hero.evaluate(img=>img.currentSrc)).includes(width<600?'home-mobile':'home-wide'));
  assert((await hero.boundingBox()).y < 812);
  for(const action of [page.locator('header .brand'),page.locator('.home-meta a'),page.locator('header .button')]) {
   const box=await action.boundingBox();assert(box && box.y>=0 && box.y+box.height<=812);
  }
  const favicon=await page.request.get(await page.locator('link[rel=icon]').getAttribute('href').then(href=>url(href)));
  assert.equal(favicon.status(),200);assert.match(await favicon.text(),/<svg/);
  await page.goto(url('/menu/'));
  assert(await page.locator('.rows li').evaluateAll(rows=>rows.every(row=>row.firstElementChild.getBoundingClientRect().right<=row.lastElementChild.getBoundingClientRect().left)));
 }
 const touch=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 const mobile=await touch.newPage();await mobile.goto(url('/'));
 for(const expected of ['true','false']){
  await mobile.locator('.toggle').tap();
  assert.equal(await mobile.locator('.toggle').getAttribute('aria-expanded'),expected);
 }
 await mobile.locator('.home-meta a').tap();
 await mobile.locator('#menu-category').tap();
 await mobile.locator('#menu-category').selectOption('bakery');
 await mobile.waitForFunction(()=>{const heading=document.querySelector('#bakery h2').getBoundingClientRect();return heading.top<innerHeight && heading.top>=document.querySelector('.category-dock').getBoundingClientRect().bottom;});
 const heading=await mobile.locator('#bakery h2').boundingBox();
 const index=await mobile.locator('.category-dock').boundingBox();
 assert(heading.y>=index.y+index.height);
 await mobile.goto(url('/privacy/'));
 assert.match(await mobile.locator('main').innerText(),/IndexedDB/);
 await touch.close();
 const keyboardPage=await context.newPage();await keyboardPage.goto(url('/'));await keyboardPage.keyboard.press('Tab');assert.equal(await keyboardPage.evaluate(()=>document.activeElement.textContent),'Skip to content');await keyboardPage.keyboard.press('Enter');assert.equal(await keyboardPage.evaluate(()=>document.activeElement.id),'main');
 await keyboardPage.setViewportSize({width:320,height:800});await keyboardPage.goto(url('/'));await keyboardPage.locator('.toggle').focus();await keyboardPage.keyboard.press('Enter');await keyboardPage.keyboard.press('Tab');assert.equal(await keyboardPage.evaluate(()=>document.activeElement.textContent),'Home');
 for(const width of [390,1440]){await page.setViewportSize({width,height:940});await page.goto(url('/'));await page.screenshot({path:'/private/tmp/third-place-'+width+'.png'});}
 console.log(JSON.stringify({layouts:paths.length*5,openMenus:paths.length*4,errorLayouts:5,issues,unfit,failed:[...new Set(failed)],errors},null,2));
 assert.deepEqual(issues,[]);assert.deepEqual(unfit,[]);assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
