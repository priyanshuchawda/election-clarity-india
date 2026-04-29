import { prepareStandaloneStaticAssets } from "./standalone-utils.mjs";

try {
  await prepareStandaloneStaticAssets();
  console.log("Standalone static assets prepared.");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
