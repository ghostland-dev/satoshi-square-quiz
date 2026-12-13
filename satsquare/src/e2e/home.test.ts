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
    expect(title).toBe("Sat Square App");
  });

  it("should offer a solo round", async () => {
    await page.goto("http://localhost:3000");
    await page.waitForSelector("a[href='/jouer']");

    const label = await page.$eval("a[href='/jouer']", (link) => link.textContent);
    expect(label).toContain("Play a round");
  });

  it("should offer a live room", async () => {
    await page.goto("http://localhost:3000");
    await page.waitForSelector("a[href='/home']");

    const label = await page.$eval("a[href='/home']", (link) => link.textContent);
    expect(label).toContain("Join a room");
  });
});
