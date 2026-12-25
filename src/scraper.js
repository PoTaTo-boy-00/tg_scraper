import { normalizeChannel, assertPublicPreview } from "./channel.js";

import { TelegramHttpClient } from "./http-client.js";
import { matchKeywords } from "./matching.js";
import { parseTelegramPage } from "./parser.js";

import { ParseError } from "./errors.js";

export class TelegramScraper {
  constructor(options = {}) {
    this.http = options.httpClient ?? new TelegramHttpClient(options);
  }

  async searchChannel(
    channelInput,
    {
      query,
      keywords = query ? [query] : [],
      matchMode = "phrase",
      maxPages = 5,
      maxResults = 100,
      signal,
    } = {},
  ) {
    const channel = normalizeChannel(channelInput);

    if (!Number.isInteger(maxPages) || maxPages < 1) {
      throw new TypeError("maxPages must be a positive integer");
    }

    if (!Number.isInteger(maxResults) || maxResults < 1) {
      throw new TypeError("maxResults must be a positive integer");
    }

    if (query !== undefined && (typeof query !== "string" || !query.trim())) {
      throw new TypeError("query must be a non-empty string");
    }

    const startedAt = Date.now();

    const results = [];
    const seen = new Set();
    const seenCursors = new Set();

    let cursor;
    let pagesFetched = 0;
    let telegramPostsSeen = 0;
    let channelTitle = null;
    let stopReason = "max_pages";

    while (pagesFetched < maxPages && results.length < maxResults) {
      // Fetch the current page.
      // console.log("[SCRAPER]", {
      //   page: pagesFetched + 1,
      //   cursor,
      // });

      const { html } = await this.http.getPage(channel, {
        // query: query?.trim(),
        before: cursor,
        signal,
        pageNumber: pagesFetched + 1
      });
      let p = parseTelegramPage(html, channel);
      // console.log("[PARSED PAGE]", {
      //   messages: p.messages.length,
      //   nextCursor: p.nextCursor,
      // });

      // Parse Telegram HTML.
      let page;

      try {
        page = parseTelegramPage(html, channel);

        if (pagesFetched === 0) {
          assertPublicPreview(html, channel);
        }
      } catch (error) {
        throw error instanceof ParseError
          ? error
          : new ParseError(`Could not parse Telegram response for ${channel}`, {
              cause: error,
            });
      }

      pagesFetched++;

      channelTitle ||= page.channelTitle;
      telegramPostsSeen += page.messages.length;

      // Local keyword filtering and deduplication.
      // console.log("Parsed messages:");
      for (const message of page.messages) {
        const key = `${message.channel}:${message.messageId}`;

        if (seen.has(key)) {
          continue;
        }

        seen.add(key);

        const match = matchKeywords(message.text, keywords, matchMode);

        if (!match.matched) {
          continue;
        }

        results.push({
          ...message,
          searchedQuery: query ?? null,
          matchedKeywords: match.matches,
        });

        if (results.length >= maxResults) {
          break;
        }
      }

      if (results.length >= maxResults) {
        stopReason = "max_results";
        break;
      }

      // Check whether another page exists.
      if (!page.nextCursor) {
        stopReason = "no_more_pages";
        break;
      }

      // Protect against repeated pagination cursors.
      if (seenCursors.has(page.nextCursor)) {
        stopReason = "repeated_cursor";
        break;
      }

      seenCursors.add(page.nextCursor);

      // Next request uses Telegram's actual cursor.
      cursor = page.nextCursor;
    }

    // Newest-first output.
    results.sort((a, b) => {
      const aTime = a.timestamp ? Date.parse(a.timestamp) : 0;

      const bTime = b.timestamp ? Date.parse(b.timestamp) : 0;

      return bTime - aTime;
    });

    return {
      channel,
      channelTitle,
      query: query ?? null,
      keywords: Array.isArray(keywords) ? keywords : [keywords],
      matchMode,

      status: results.length ? "success" : "empty",

      pagesFetched,
      telegramPostsSeen,
      matchingPosts: results.length,
      stopReason,
      durationMs: Date.now() - startedAt,

      results,
    };
  }
}
