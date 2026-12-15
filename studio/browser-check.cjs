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
    assert.equal(await page.$$eval(".collection-card",els=>els.length),11);
    await page.screenshot({path:path.join(os.tmpdir(),"jb-studio-desktop.png")});
    await page.click('.nav-item[href="#/collection/icons"]');
    await page.waitForSelector(".filters");
    const iconCount=await page.evaluate(async()=>{
      const {assets}=await (await fetch("/studio/catalogue.json")).json();
      const icons=assets.filter(a=>a.id.startsWith("icon."));
      await Promise.all(icons.map(async a=>{
        const img=new Image();img.src=a.preview;await img.decode();
        if(!img.naturalWidth)throw Error("Empty icon preview: "+a.id);
      }));
      return icons.length;
    });
    assert.equal(iconCount,113);
    await page.type('input[aria-label="Search icons"]',"direction of travel");
    await page.waitForSelector('.asset-card[href="#/asset/icon.compass"]');
    await page.click('.asset-card[href="#/asset/icon.compass"]');
    await page.waitForSelector(".inspector a[download]");
    const response=await page.evaluate(async()=> (await fetch(document.querySelector(".inspector a[download]").href)).text());
    assert(response.includes("<svg"));
    await page.type('input[aria-label="Search all assets"]',"location");await page.keyboard.press("Enter");
    await page.waitForSelector(".results h2");
    assert((await page.$$(".results h2")).length>1);
    for(const retired of ["collection/archive","collection/studies","asset/wip%2Fjuliet-font-test.html","document/%2Fbranding%2Fwip%2Fjuliet-font-test.html"]){
      await page.goto(base+"/#/"+retired);
      await page.waitForFunction(()=>location.hash==="#/" && !!document.querySelector(".collection-card"));
    }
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
    await open("asset/social.youtube-profile-petrol-monogram-v1");
    await page.waitForSelector('a[href*="#/social-editor/"]');
    await page.click('a[href*="#/social-editor/"]');
    await page.waitForSelector('pierce/#picture canvas');
    const selected=await page.$eval('pierce/#template',el=>el.value);
    assert.equal(selected,"youtube-profile-petrol-monogram");
    assert.equal(await page.$("iframe.reference-document"),null);
    assert.equal(await page.$("pierce/#signature"),null);
    await page.select('pierce/#theme',"Chalk");
    await page.click('pierce/#png');
    const exportPath=path.join(downloads,"youtube-profile-petrol-monogram-v1.png");
    for(let i=0;i<150&&!fs.existsSync(exportPath);i++)await new Promise(r=>setTimeout(r,50));
    assert.equal(fs.readFileSync(exportPath).readUInt32BE(16),800);
    await page.click('.crumb a[href="#/collection/social"]');
    await page.waitForSelector('.filters');
    await open("asset/jb.brand.mark.v1");await page.waitForSelector("video");
    await page.waitForFunction(()=>document.querySelector("video")?.readyState>=1);
    assert.equal(await page.$eval("main h1", el=>el.textContent),"Film through the J");
    await page.select(".inspector select","1");
    await page.waitForFunction(()=>document.querySelector("video")?.currentSrc.endsWith("mark-to-video.mp4"));
    assert((await page.$eval(".inspector a[download]",el=>el.href)).endsWith("mark-to-video.mp4"));
    await page.click('a[href*="#/edit/"]');
    await page.waitForFunction(()=>document.querySelector("#studio")&&!document.querySelector("#studio").hidden);
    await page.waitForFunction(()=>document.querySelector("#frame")?.contentWindow?.jbSeek);
    assert.equal(await page.$eval("#manifest",el=>JSON.parse(el.textContent).id),"jb.brand.film-through-j.v1");
    assert.equal(await page.$eval('[name=style]',e=>e.value),"Mark to video");
    await page.select('[name=sourceMode]',"Solid colour");
    await page.select('[name=solidColour]',"Currant Pink");
    for (const direction of ["Video to mark","Mark to video"]) {
      await page.select('[name=style]',direction);
      await page.waitForFunction(open=>{
        const frame=document.querySelector('#frame')?.contentWindow;
        const main=frame?.document.querySelector('#main'), lens=frame?.document.querySelector('#lens');
        if(!main||!lens||!frame.jbSeek||frame.getComputedStyle(main).backgroundColor!=="rgb(255, 66, 145)") return false;
        frame.jbSeek(0);const first=lens.getAttribute("transform");
        frame.jbSeek(2.8);const final=lens.getAttribute("transform");
        return open ? first==="scale(1)"&&final!==first : final==="scale(1)"&&first!==final;
      },{},direction==="Mark to video");
    }
    await page.select('[name=sourceMode]',"Coastal footage");
    await page.waitForFunction(()=>!!document.querySelector('#frame')?.contentDocument?.querySelector('#film'));
    await page.click('.crumb a[href="#/collection/motion"]');
    await page.waitForSelector('.filters');
    const statusFilter = 'select[aria-label="Filter by status"]';
    assert.equal(await page.$eval(statusFilter, el => el.value), "Preview");
    for (const status of ["Preview", "Planned"]) {
      await page.select(statusFilter, status);
      await page.waitForFunction(expected => {
        const labels = Array.from(document.querySelectorAll(".asset-grid small"));
        return labels.length > 0 && labels.every(el => el.textContent.startsWith(expected));
      }, {}, status);
    }
    await page.click('.nav-item[href="#/tool/globe"]');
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
    await page.click('.nav-item[href="#/tool/remotion"]');
    await page.waitForSelector('.remotion-studies');
    await page.goBack();await page.waitForSelector('input[name="placeSearch"]');
    await page.goForward();await page.waitForSelector('.remotion-studies');
    await page.reload();await page.waitForSelector('.remotion-studies');
    await page.click('.brand');await page.waitForSelector(".collection-card");
    for (const [old,hash] of [["/globe","#/tool/globe"],["/studies","#/tool/remotion"],["/motion/library/studio/index.html","#/collection/motion"],["/branding/logo/Start%20Here.html","#/"],["/branding/Juliett%20Bravo%20-%20Approved%20Logo/Start%20Here.html","#/"]]){
      await page.goto(base+old);assert.equal(new URL(page.url()).hash,hash);await page.waitForSelector(".side .brand");
    }
    await open("asset/logo.mark");await page.click('a[href*="#/document/"]');
    await page.waitForFunction(()=>document.querySelector(".reference-document")?.contentDocument?.querySelector("#logos button"));
    assert.equal(await page.$eval(".reference-document",e=>!!e.contentDocument.querySelector("nav")),false);
    await page.setViewport({width:390,height:844});await open("");
    await page.click(".menu");await page.click('.nav-item[href="#/collection/fonts"]');
    await page.waitForSelector(".asset-card");assert.equal(await page.$$(".asset-card").then(a=>a.length),3);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("Desktop, mobile, grouped search, originals, selected inks, mockups, video playback metadata and Motion Studio handoff passed.");
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
