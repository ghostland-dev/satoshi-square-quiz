import puppeteer, { Browser, Page } from "puppeteer";

describe("Home Page", () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await puppeteer.launch({ headless: true });
    page = await browser.newPage();
  });

  afterAll(async () => {
    await browser.close();
  });

  it("should display the correct title", async () => {
    await page.goto("http://localhost:3000");
    await page.waitForSelector("title");

    const title = await page.title();
    expect(title).toBe("Sat Square");
  });

  it("should offer join and account actions", async () => {
    await page.goto("http://localhost:3000");
    await page.waitForSelector("a.ss-btn");

    const labels = await page.$$eval("a.ss-btn", (links) =>
      links.map((link) => link.textContent?.trim() || "")
    );
    expect(labels.some((label) => label.includes("Join a room"))).toBe(true);
    expect(labels.some((label) => label.includes("Sign in"))).toBe(true);
    expect(labels.some((label) => label.includes("Host a game"))).toBe(true);
  });
});
