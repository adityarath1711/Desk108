const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true,args:["--disable-dev-shm-usage","--no-sandbox"]});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,offline:true});
  const page=await context.newPage(), errors=[],network=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href);
  await page.waitForSelector('.gcell[data-a="A1"]');
  await page.getByRole("button",{name:"Interest calculator",exact:true}).click();
  await page.locator("#prompt").fill("Calculate simple interest using B2, B3 and B4 in B5");
  await page.getByRole("button",{name:"Preview AI action"}).click();
  await page.getByRole("button",{name:"Apply action"}).click();
  assert((await page.locator('.gcell[data-a="B5"]').innerText()).includes("16,000"));
  await page.locator("#nameBox").fill("B2");await page.locator("#nameBox").press("Enter");
  await page.locator("#formulaInput").fill("200000");await page.locator("#formulaInput").press("Enter");
  assert((await page.locator('.gcell[data-a="B5"]').innerText()).includes("32,000"));
  await page.locator("#fileBtn").click();
  const [download]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Export Excel (.xlsx)",exact:true}).click()]);
  assert(download.suggestedFilename().endsWith(".xlsx"));
  await page.reload(); await page.waitForSelector('.gcell[data-a="A1"]');
  assert((await page.locator('.gcell[data-a="B5"]').innerText()).includes("32,000"));
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log("PASS: actual packaged SheetMind offline in Linux Chromium: natural-language interest, recalculation, XLSX export and same-profile reload; zero HTTP(S) requests.");
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
