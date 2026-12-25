import { ChannelUnavailableError } from "./errors.js";

export function normalizeChannel(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new TypeError(
      "channel must be a non-empty username or t.me URL"
    );
  }

  let value = input.trim();

  value = value
    .replace(/^https?:\/\/t\.me\/(?:s\/)?/i, "")
    .replace(/^t\.me\/(?:s\/)?/i, "");

  value = value.replace(/^@/, "").replace(/\/.*$/, "").trim();

  if (!/^[A-Za-z0-9_]{5,32}$/.test(value)) {
    throw new TypeError(`Invalid Telegram channel username: ${input}`);
  }

  return value;
}

export function assertPublicPreview(html, channel) {
  const hasHeader =
    html.includes("tgme_channel_info") ||
    html.includes("tgme_page_title");

  const hasPosts = html.includes("tgme_widget_message");

  if (!hasHeader && !hasPosts) {
    throw new ChannelUnavailableError(channel);
  }
}