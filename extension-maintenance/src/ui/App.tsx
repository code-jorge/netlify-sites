import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Surfaces, useNetlifyExtensionUIFetch } from "@netlify/sdk/ui/react";
import { SurfaceRouter, SurfaceRoute } from "@netlify/sdk/ui/react/components";
import { useState } from "react";
import { SiteGeneralConfiguration } from "./surfaces/SiteGeneralConfiguration.jsx";


import type { AppRouter } from "../server/router.js";
import { TRPCProvider } from "./trpc.js";

export const App = () => {
  const fetch = useNetlifyExtensionUIFetch();
  const [queryClient] = useState(() => new QueryClient());
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [ httpBatchLink({ url: "/api/trpc", fetch, }) ],
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        <SurfaceRouter>
          <SurfaceRoute surface={Surfaces.SiteGeneralConfiguration}>
            <SiteGeneralConfiguration />
          </SurfaceRoute>
        </SurfaceRouter>
      </TRPCProvider>
    </QueryClientProvider>
  );
};
