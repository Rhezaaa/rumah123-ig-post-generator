import Parser from "rss-parser";

const parser = new Parser();

/**
 * Fetches the latest Indonesian property news from Google News RSS.
 * We use Google News RSS instead of a single publisher feed so the
 * generator always has fresh, varied stories to draw from, and doesn't
 * break if one specific site changes its feed URL.
 *
 * @param {number} limit - how many top stories to return
 * @returns {Promise<Array<{title: string, link: string, pubDate: string, source: string}>>}
 */
export async function fetchPropertyNews(limit = 5) {
  const query = encodeURIComponent("properti Indonesia OR KPR OR harga rumah");
  const feedUrl = `https://news.google.com/rss/search?q=${query}&hl=id&gl=ID&ceid=ID:id`;

  const feed = await parser.parseURL(feedUrl);

  return feed.items.slice(0, limit).map((item) => ({
    title: item.title,
    link: item.link,
    pubDate: item.pubDate,
    source: item?.creator || item?.source || "Google News",
  }));
}
