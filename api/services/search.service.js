import { TelegramScraper } from "../../src/index.js";

const scraper = new TelegramScraper({
  maxRetries: 1,
  minRequestIntervalMs: 1000,
});

export async function executeSearch(input) {
  const { channels, keywords, matchMode, maxPages, maxResults } = input;

  const startedAt = Date.now();

  const allResults = new Map();
  const channelSummaries = [];
  const errors = [];

  // Traverse every requested channel.
  for (const channel of channels) {
    const channelSummary = {
      channel,
      searchesPerformed: 0,
      matchingPosts: 0,
      status: "success",
    };
    const channelPostKeys = new Set();

    // Search each keyword inside the current channel.
    for (const keyword of keywords) {
      //   if (allResults.size >= maxResults) {
      //     break;
      //   }

      try {
        // const remainingResults = maxResults - allResults.size;
        const remainingResults = maxResults;

        const searchResult = await scraper.searchChannel(channel, {
          query: keyword,
          keywords: [keyword],
          matchMode,
          maxPages,
          maxResults: remainingResults,
        });

        channelSummary.searchesPerformed++;

        for (const post of searchResult.results) {
          const key = `${post.channel}:${post.messageId}`;
          channelPostKeys.add(key);

          if (allResults.has(key)) {
            const existing = allResults.get(key);

            existing.matchedKeywords = [
              ...new Set([
                ...existing.matchedKeywords,
                ...post.matchedKeywords,
              ]),
            ];
          } else {
            allResults.set(key, post);
          }
        }
      } catch (error) {
        channelSummary.status = "partial";

        errors.push({
          channel,
          keyword,
          message: error.message,
        });
      }
    }

    channelSummary.matchingPosts = channelPostKeys.size;

    channelSummaries.push(channelSummary);
  }

  const results = [...allResults.values()]
    .sort((a, b) => {
      return Date.parse(b.timestamp || 0) - Date.parse(a.timestamp || 0);
    })
    .slice(0, maxResults);

  for (const summary of channelSummaries) {
    summary.matchingPosts = results.filter(
      (post) => post.channel.toLowerCase() === summary.channel.toLowerCase(),
    ).length;
  }

  return {
    status: errors.length
      ? results.length
        ? "partial"
        : "error"
      : results.length
        ? "success"
        : "empty",

    totalChannels: channels.length,
    totalKeywords: keywords.length,
    totalSearches: channelSummaries.reduce(
      (sum, item) => sum + item.searchesPerformed,
      0,
    ),

    totalResults: results.length,
    durationMs: Date.now() - startedAt,

    channels: channelSummaries,
    errors,
    results,
  };
}
