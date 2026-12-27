const {chromium}=require('playwright');const path=require('path'),assert=require('assert');(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,offline:true});const page=await context.newPage();let errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())});await page.goto('file://'+path.resolve('SheetMind-AI-0.1.html'));await page.waitForSelector('.gcell[data-a="A1"]');await page.screenshot({path:'sheetmind-src/screenshot.png'});
 await page.getByRole('button',{name:'Interest calculator',exact:true}).click();
 await page.locator('#prompt').fill('Calculate simple interest using B2, B3 and B4 in B5');await page.getByRole('button',{name:'Preview AI action'}).click();await page.getByRole('button',{name:'Apply action'}).click();await page.waitForSelector('.gcell[data-a="B5"]');assert((await page.locator('.gcell[data-a="B5"]').innerText()).includes('16,000'));
 await page.locator('#nameBox').fill('B2');await page.locator('#nameBox').press('Enter');await page.locator('#formulaInput').fill('200000');await page.locator('#formulaInput').press('Enter');assert((await page.locator('.gcell[data-a="B5"]').innerText()).includes('32,000'));
 await page.locator('#prompt').fill('Calculate compound interest using B2, B3 and B4 in B6');await page.getByRole('button',{name:'Preview AI action'}).click();await page.getByRole('button',{name:'Apply action'}).click();assert((await page.locator('.gcell[data-a="B6"]').innerText()).includes('33,280'));
 await page.locator('#viewport').focus();await page.keyboard.press('Control+z');assert((await page.locator('.gcell[data-a="B6"]').innerText())==='');
 await page.getByRole('button',{name:'Sales overview',exact:true}).click();
 await page.locator('#prompt').fill('Create a bar chart from A1:C7');await page.getByRole('button',{name:'Preview AI action'}).click();await page.getByRole('button',{name:'Apply action'}).click();assert(await page.locator('#chartTray').isVisible());
 await page.locator('#fileBtn').click();const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export Excel (.xlsx)',exact:true}).click()]);await download.saveAs('sheetmind-src/test-export.xlsx');
 await page.locator('#fileInput').setInputFiles('sheetmind-src/test-export.xlsx');await page.waitForTimeout(700);assert((await page.locator('.gcell[data-a="E8"]').innerText()).includes('5,08,500'));
 // Test keyboard editing
 await page.locator('#nameBox').fill('H2');await page.locator('#nameBox').press('Enter');await page.keyboard.type('42');await page.keyboard.press('Enter');assert((await page.locator('.gcell[data-a="H2"]').innerText())==='42');
 // Verify an actual cell can be selected by clicking.
 await page.locator('.gcell[data-a="D3"]').click();assert((await page.locator('#nameBox').inputValue())==='D3');
 console.log(JSON.stringify({errors,requests,success:true}));assert.deepStrictEqual(errors,[]);assert.deepStrictEqual(requests,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
