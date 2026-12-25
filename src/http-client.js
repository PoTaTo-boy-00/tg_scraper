import { HttpStatusError } from "./errors.js";
import { writeFile } from "node:fs/promises";
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function retryAfterMs(response) {
  const value = response.headers.get("retry-after");

  if (!value) return null;

  const seconds = Number(value);

  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  const date = Date.parse(value);

  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

export class TelegramHttpClient {
  constructor({
    fetchImpl = globalThis.fetch,
    timeoutMs = 15000,
    minRequestIntervalMs = 1000,
    maxRetries = 3,
    baseBackoffMs = 1000,
    maxBackoffMs = 30000,
  } = {}) {
    if (typeof fetchImpl !== "function") {
      throw new TypeError("A Fetch-compatible fetchImpl is required");
    }

    Object.assign(this, {
      fetchImpl,
      timeoutMs,
      minRequestIntervalMs,
      maxRetries,
      baseBackoffMs,
      maxBackoffMs,
    });

    this.lastRequestAt = 0;
  }

  async pace() {
    const elapsed = Date.now() - this.lastRequestAt;

    if (elapsed < this.minRequestIntervalMs) {
      await sleep(this.minRequestIntervalMs - elapsed);
    }

    this.lastRequestAt = Date.now();
  }

  async getPage(channel, { query, before, signal, pageNumber = 1 } = {}) {
    const url = new URL(`https://t.me/s/${encodeURIComponent(channel)}`);

    if (query) {
      url.searchParams.set("q", query);
    }

    if (before) {
      url.searchParams.set("before", String(before));
    }

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      await this.pace();

      const timeout = AbortSignal.timeout(this.timeoutMs);

      const requestSignal = signal
        ? AbortSignal.any([signal, timeout])
        : timeout;

      let response;

      try {
        // console.log("[HTTP REQUEST]", {
        //   url: url.toString(),
        //   query: url.searchParams.get("q"),
        //   before: url.searchParams.get("before"),
        // });
        response = await this.fetchImpl(url, {
          method: "GET",
          headers: {
            "user-agent":
              "Mozilla/5.0 (compatible; PublicChannelResearchBot/1.0)",
            accept: "text/html,application/xhtml+xml",
            "accept-language": "en-US,en;q=0.9",
          },
          signal: requestSignal,
        });
      } catch (error) {
        if (signal?.aborted) {
          throw signal.reason ?? error;
        }

        if (attempt >= this.maxRetries) {
          throw error;
        }

        await sleep(
          Math.min(this.baseBackoffMs * 2 ** attempt, this.maxBackoffMs),
        );

        continue;
      }

      if (response.ok) {
        const html = await response.text();

        // const filename = `page-${pageNumber}.html`;
        // await writeFile(filename, html);

        // console.log(`Saved HTML to ${filename}`);

        return { html, url: url.toString() };

       
      }

      if (!RETRYABLE.has(response.status) || attempt >= this.maxRetries) {
        throw new HttpStatusError(response.status, url.toString());
      }

      const serverDelay =
        response.status === 429 ? retryAfterMs(response) : null;

      const exponential = Math.min(
        this.baseBackoffMs * 2 ** attempt,
        this.maxBackoffMs,
      );

      const jittered = exponential * (0.8 + Math.random() * 0.4);

      await sleep(serverDelay ?? Math.min(jittered, this.maxBackoffMs));
    }

    throw new HttpStatusError(0, url.toString());
  }
}
