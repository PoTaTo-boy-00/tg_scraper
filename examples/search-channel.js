import { TelegramScraper } from "../src/index.js";

const [, , channel = "clashreport", query = "aircraft"] =
  process.argv;

const scraper = new TelegramScraper({
  minRequestIntervalMs: 1000,
  timeoutMs: 15000,
  maxRetries: 3
});

try {
  const report = await scraper.searchChannel(channel, {
    query,

    // Independent local verification.
    keywords: [query],

    matchMode: "phrase",

    maxPages: 3,
    maxResults: 50
  });

  console.log(JSON.stringify(report, null, 2));

} catch (error) {
  console.error(error.name, error.message);
  process.exitCode = 1;
}