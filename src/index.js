import "dotenv/config";
import { fetchPropertyNews } from "./fetchNews.js";
import { generateInstagramPost } from "./generatePost.js";

async function main() {
  console.log("Fetching latest Indonesian property news...");
  const news = await fetchPropertyNews(5);

  if (news.length === 0) {
    console.error("No news items found. Aborting.");
    process.exit(1);
  }

  console.log(`Found ${news.length} stories:`);
  news.forEach((n, i) => console.log(`  ${i + 1}. ${n.title}`));

  console.log("\nGenerating Instagram caption with Claude...");
  const caption = await generateInstagramPost(news);

  console.log("\n===== GENERATED INSTAGRAM POST =====\n");
  console.log(caption);
  console.log("\n=====================================\n");
}

main().catch((err) => {
  console.error("Pipeline failed:", err);
  process.exit(1);
});
