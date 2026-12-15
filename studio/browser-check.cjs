// Run against an already-started local Studio.
const {createRequire}=require("node:module");
const path=require("node:path"),fs=require("node:fs"),os=require("node:os");
const assert=require("node:assert/strict");
const puppeteer=createRequire(path.join(__dirname,"../motion/package.json"))("puppeteer-core");
const base=process.env.STUDIO_URL||"http://127.0.0.1:4320";
async function run(){
  const cache=path.join(os.homedir(),".cache/hyperframes/chrome/chrome-headless-shell");
  const chrome=process.env.CHROME_EXECUTABLE||path.join(cache,fs.readdirSync(cache,{recursive:true}).find(f=>f.endsWith("/chrome-headless-shell")));
  const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:["--disable-background-networking"]});
  try{
    const page=await browser.newPage();
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.setViewport({width:1440,height:960});
    const open=async hash=>{await page.goto(base+"/#/"+hash);await page.waitForSelector("main h1")};
    await open("");
    assert.equal(await page.$$eval(".collection-card",els=>els.length),13);
    await page.screenshot({path:path.join(os.tmpdir(),"jb-studio-desktop.png")});
    await page.click('.nav-item[href="#/collection/icons"]');
    await page.waitForSelector(".filters");
    await page.type('input[aria-label="Search icons"]',"direction of travel");
    await page.waitForSelector('.asset-card[href="#/asset/icon.compass"]');
    await page.click('.asset-card[href="#/asset/icon.compass"]');
    await page.waitForSelector(".inspector a[download]");
    const response=await page.evaluate(async()=> (await fetch(document.querySelector(".inspector a[download]").href)).text());
    assert(response.includes("<svg"));
    await page.type('input[aria-label="Search all assets"]',"location");await page.keyboard.press("Enter");
    await page.waitForSelector(".results h2");
    assert((await page.$$(".results h2")).length>1);
    await open("asset/logo.mark");await page.waitForSelector("select");
    await page.select("select","Currant Pink");await page.waitForFunction(async()=>{
      const a=document.querySelector(".action[download]");
      return a&&(await(await fetch(a.href)).text()).includes('#FF4291');
    });
    const downloads=fs.mkdtempSync(path.join(os.tmpdir(),"jb-studio-export-"));
    const cdp=await page.createCDPSession();
    await cdp.send("Page.setDownloadBehavior",{behavior:"allow",downloadPath:downloads});
    await page.click(".png");
    const name=path.join(downloads,"Standalone JB mark-Currant Pink.png");
    for(let i=0;i<100&&!fs.existsSync(name);i++)await new Promise(r=>setTimeout(r,50));
    const png=fs.readFileSync(name);
    assert.equal(png.readUInt32BE(16),1024);
    assert.equal(png.readUInt32BE(20),1024);
    assert.equal(png[25],6); // truecolour with alpha
    await open("asset/hoodie.petrol");await page.waitForSelector("select");
    await page.select("select","Chalk");
    await page.waitForFunction(()=>document.querySelector(".action[download]")?.href.endsWith("petrol--chalk.jpg"));
    await page.waitForFunction(async()=>{const a=[...document.querySelectorAll("a")].find(a=>a.textContent==="Download print artwork");return a&&(await(await fetch(a.href)).text()).includes("#F8F4EA")});
    await open("asset/jb.brand.mark.v1");await page.waitForSelector("video");
    await page.waitForFunction(()=>document.querySelector("video")?.readyState>=1);
    await page.click('a[href*="index.html?asset="]');
    await page.waitForFunction(()=>document.querySelector("#studio")&&!document.querySelector("#studio").hidden);
    await page.waitForFunction(()=>document.querySelector("#frame")?.contentWindow?.jbSeek);
    assert.equal(await page.$eval("#manifest",el=>JSON.parse(el.textContent).id),"jb.brand.mark.v1");
    await page.goto(base+"/globe");
    const place='input[name="placeSearch"]';
    await page.waitForSelector(place);
    await page.type(place,"Horta");
    await page.waitForSelector('#place-options [role="option"]',{visible:true});
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForFunction(()=>document.querySelector("#frame")?.contentWindow?.globeConfig?.params.title==="Horta");
    assert.deepEqual(await page.$$eval('[name="latitude"],[name="longitude"]',els=>els.map(el=>Number(el.value))),[38.53466,-28.64476]);
    await page.focus(place);await page.$eval(place,el=>el.select());
    await page.type(place,"Cape Town");
    await page.waitForFunction(()=>document.querySelector("#place-options button")?.textContent.startsWith("Cape Town"));
    await page.click("#place-options button");
    assert.equal(await page.$eval(place,el=>el.getAttribute("aria-expanded")),"false");
    assert.equal(await page.$eval('[name="title"]',el=>el.value),"Cape Town");
    await page.setViewport({width:390,height:844});await open("");
    await page.click(".menu");await page.click('.nav-item[href="#/collection/fonts"]');
    await page.waitForSelector(".asset-card");assert.equal(await page.$$(".asset-card").then(a=>a.length),3);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("Desktop, mobile, grouped search, originals, selected inks, mockups, video playback metadata and Motion Studio handoff passed.");
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
