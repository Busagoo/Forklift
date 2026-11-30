import { defineCloudflareConfig } from "@opennextjs/cloudflare";

if (typeof process !== "undefined" && !process.version) {
  (process as any).version = "v20.0.0";
}

export default defineCloudflareConfig({});
