export class TelegramScraperError extends Error {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "TelegramScraperError";
  }
}

export class ChannelUnavailableError extends TelegramScraperError {
  constructor(
    channel,
    message = "Channel is unavailable or has no public web preview"
  ) {
    super(`${message}: ${channel}`);
    this.name = "ChannelUnavailableError";
    this.channel = channel;
  }
}

export class HttpStatusError extends TelegramScraperError {
  constructor(status, url) {
    super(`Telegram returned HTTP ${status} (${url})`);
    this.name = "HttpStatusError";
    this.status = status;
    this.url = url;
  }
}

export class ParseError extends TelegramScraperError {
  constructor(message, options) {
    super(message, options);
    this.name = "ParseError";
  }
}