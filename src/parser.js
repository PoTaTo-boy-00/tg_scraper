import * as cheerio from "cheerio";
import { ParseError } from "./errors.js";

function parseViews(value) {
  if (!value) return null;

  const match = value
    .trim()
    .replace(/,/g, "")
    .toLowerCase()
    .match(/^([\d.]+)\s*([km])?$/);

  if (!match) {
    return Number.isFinite(Number(value))
      ? Number(value)
      : null;
  }

  const multiplier =
    match[2] === "k"
      ? 1000
      : match[2] === "m"
        ? 1000000
        : 1;

  return Math.round(Number(match[1]) * multiplier);
}


function parseCursor($) {
  const node = $("a.tme_messages_more").first();

  // Telegram can expose either cursor attribute.
  const dataBefore = node.attr("data-before");
  const dataAfter = node.attr("data-after");

  const cursor = dataBefore || dataAfter;

  if (cursor && /^\d+$/.test(cursor)) {
    return cursor;
  }

  // Fallback: extract cursor from pagination URL.
  const href = node.attr("href") || "";

  try {
    const url = new URL(href, "https://t.me");

    const before = url.searchParams.get("before");
    const after = url.searchParams.get("after");

    const value = before || after;

    return value && /^\d+$/.test(value)
      ? value
      : null;
  } catch {
    return null;
  }
}

export function parseTelegramPage(html, channel) {
  if (typeof html !== "string" || !html.trim()) {
    throw new ParseError(
      "Telegram returned an empty HTML document"
    );
  }

  const $ = cheerio.load(html);

  const messages = [];

  $(".tgme_widget_message[data-post]").each(
    (_, element) => {
      const node = $(element);

      const dataPost = node.attr("data-post") || "";

      const match = dataPost.match(/^([^/]+)\/(\d+)$/);

      if (!match) return;

      const postChannel = match[1];
      const messageId = match[2];

      const textNode = node
        .find(".tgme_widget_message_text")
        .first();

      // text() preserves Telegram's split <mark> highlights.
      const text = textNode
        .text()
        .replace(/\u00a0/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const dateText =
        node
          .find(".tgme_widget_message_date time[datetime]")
          .attr("datetime") ||
        node.find("time[datetime]").first().attr("datetime") ||
        null;

      const date = dateText ? new Date(dateText) : null;

      const timestamp =
        date && !Number.isNaN(date.getTime())
          ? date.toISOString()
          : null;

      const views = parseViews(
        node.find(".tgme_widget_message_views").first().text()
      );

      messages.push({
        channel: postChannel || channel,
        messageId,
        url: `https://t.me/${postChannel || channel}/${messageId}`,
        text,
        timestamp,
        views
      });
    }
  );

  const channelTitle = $(
    ".tgme_channel_info_header_title, .tgme_page_title"
  )
    .first()
    .text()
    .trim() || null;

  const nextCursor = parseCursor($);

  return {
    channel,
    channelTitle,
    messages,
    nextCursor
  };
}