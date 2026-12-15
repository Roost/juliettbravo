import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import puppeteer from "puppeteer-core";
const origin = "http://127.0.0.1:" + (process.env.PORT || 4320);
const chromeRoot = path.join(
  os.homedir(),
  ".cache/hyperframes/chrome/chrome-headless-shell"
);
function find(dir) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) {
      const found = find(p);
      if (found) return found;
    } else if (d.name === "chrome-headless-shell") return p;
  }
}
const chrome = process.env.CHROME_EXECUTABLE || find(chromeRoot);
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--disable-background-networking"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960 });
  await page.goto(origin+"/#/collection/motion");
  await page.waitForSelector('.filters input');
  await page.type('.filters input',"destination label");
  await page.click('.asset-card[href="#/asset/jb.location.lower-third.v1"]');
  await page.waitForSelector('.action[href*="#/edit/"]');
  await page.click('.action[href*="#/edit/"]');
  await page.waitForFunction(()=>document.querySelector("#frame")?.contentWindow?.jbSeek);
  await page.screenshot({path:path.join(os.tmpdir(),"juliett-bravo-studio-review.png")});
  await page.click("#safe");
  await page.click("#play");
  await page.waitForFunction(
    () => document.querySelector("#play").textContent === "Pause"
  );
  await page.click("#play");
  await page.$eval("[name=title]", (e) => {
    e.value = "São Jorge · 港の朝 · ميناء هورتا";
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.waitForFunction(() =>
    document
      .querySelector("#frame")
      .contentDocument?.querySelector(".headline")
      ?.textContent.includes("São Jorge")
  );
  await page.waitForFunction(
    () => document.querySelector("#frame").contentWindow?.jbSeek
  );
  const determinism = await page.evaluate(() => {
    const f = document.querySelector("#frame").contentWindow;
    const shot = () => {
      const e = f.document.querySelector("#object");
      return [
        e.style.cssText,
        f.document.querySelector(".second")?.style.cssText,
      ].join("/");
    };
    f.jbSeek(0.38);
    const a = shot();
    f.jbSeek(2.4);
    f.jbSeek(0.38);
    return [a, shot(), f.document.fonts.check("500 32px Juliett")];
  });
  assert.equal(determinism[0], determinism[1]);
  assert(determinism[2]);
  await page.select("#delivery select", "review");
  await page.click("#render");
  await page.waitForSelector("#result a", { timeout: 120000 });
  const file = await page.$eval("#result a", (e) => e.href);
  assert.equal((await fetch(file, { method: "HEAD" })).status, 200);
  await page.click("#history");
  await page.waitForSelector("#past[open] .receipt");
  // Evaluate long copy against the real shaped DOM in both orientations and treatments.
  for (const [size,treatment] of [["hd","Workshop"],["vertical","Paper"]]) {
    const study=await fetch(origin+"/library/api/prepare",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({id:"jb.story.title.v1",size,params:{title:"São Jorge · ميناء هورتا · 港の朝 · ".repeat(7),treatment}})});
    assert.equal(study.status,200);
    await page.goto(origin+(await study.json()).url);
    await page.waitForFunction(()=>window.jbSeek);
    const fits=await page.evaluate(()=>{
      window.jbSeek(2);
      const content=document.querySelector(".headline").getBoundingClientRect();
      const canvas=document.querySelector("#root").getBoundingClientRect();
      return content.x>=canvas.width*.095 && content.right<=canvas.width*.905 && content.y>=canvas.height*.095 && content.bottom<=canvas.height*.905;
    });
    assert(fits,"Long international title exceeded safe area in "+size);
  }
  const result = await fetch(origin + "/library/api/index");
  assert.equal((await result.json()).assets.length, 154);
  console.log(
    "Browser review passed. Search, actual preview, transport, international copy, exact backward seek, local export, download and history."
  );
} finally {
  await browser.close();
}
