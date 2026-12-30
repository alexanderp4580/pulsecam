import { chromium } from "playwright";

const [url, video, seconds = "24", screenshot, mode = "phone"] = process.argv.slice(2);
const args = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"];
if (video !== "none") args.push(`--use-file-for-fake-video-capture=${video}`);
const browser = await chromium.launch({ args, executablePath: process.env.CHROMIUM_PATH });
const viewport = mode === "phone" ? { width: 412, height: 915 } : { width: 1280, height: 800 };
const page = await browser.newPage({ viewport, ignoreHTTPSErrors: true });
page.on("pageerror", (error) => console.log("page error:", error.message));
page.on("requestfailed", (request) => console.log("request failed:", request.url()));
await page.addInitScript(() => {
  document.addEventListener("securitypolicyviolation", (event) => console.log(`blocked: ${event.violatedDirective} ${event.blockedURI}`));
});
page.on("console", (entry) => entry.text().startsWith("blocked:") && console.log(entry.text()));
const hosts = new Set();
page.on("response", (response) => hosts.add(new URL(response.url()).host));

await page.goto(url);
if (screenshot) await page.screenshot({ path: `${screenshot}-start.png` });
await page.click("button");
let previous = "";
for (let i = 0; i < Number(seconds) * 2; i++) {
  await page.waitForTimeout(500);
  const line = await page.evaluate(() => [document.body.dataset.state, document.querySelector("output").textContent, document.querySelectorAll(".done").length].join(" | "));
  if (line !== previous) console.log(`${(i + 1) / 2}s ${line}`);
  previous = line;
}
if (screenshot) await page.screenshot({ path: `${screenshot}-end.png` });
console.log("hosts that answered:", [...hosts].join(", "));
await browser.close();
