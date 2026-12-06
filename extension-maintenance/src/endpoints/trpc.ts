import { type Config } from "@netlify/functions";
import { createNetlifyTRPCHandler } from "@netlify/sdk/ui/functions/trpc";
import { appRouter } from "../server/router.js";

export const config: Config = {
  path: ["/api/trpc{/*}?"],
};

// Explicit annotation keeps the declaration emit portable under TypeScript 6 (TS2883).
const handler: ReturnType<typeof createNetlifyTRPCHandler> = createNetlifyTRPCHandler({
  endpoint: "/api/trpc",
  router: appRouter,
});

export default handler;
