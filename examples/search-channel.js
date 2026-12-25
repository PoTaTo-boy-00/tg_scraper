
import { TelegramScraper } from "../src/index.js";

const channel = process.argv[2];
const cliKeywords = process.argv.slice(3);

if (!channel || cliKeywords.length === 0) {
  console.error(
    'Usage: node examples/search-channel.js <channel> "<query>" ["<keyword2>" ...]'
  );
  process.exit(1);
}

// First argument = Telegram search query
const query = cliKeywords[0];

// All arguments = local keyword list
const keywords = cliKeywords;

const scraper = new TelegramScraper({
  minRequestIntervalMs: 1000,
  timeoutMs: 15000,
  maxRetries: 3
});

console.log("Telegram query:", query);
console.log("Local keywords:", keywords);

try {
  const report = await scraper.searchChannel(channel, {
    query,
    keywords,
    matchMode: "any",
    maxPages: 5,
    maxResults: 100
  });

  console.log(JSON.stringify(report, null, 2));

} catch (error) {
  console.error(error.name, error.message);
  process.exitCode = 1;
}
