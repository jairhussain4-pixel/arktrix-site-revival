import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer-4-vip-blessing.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/offer-4/vip-blessing")({
  head: () => ({
    meta: [
      { title: "VIP Blessing — Time to Prosperity" },
      {
        name: "description",
        content:
          "Watch your private VIP Blessing message and unlock your spiritual sanctuary collection.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "VIP Blessing — Time to Prosperity" },
      {
        property: "og:description",
        content:
          "Watch your private VIP Blessing message and unlock your spiritual sanctuary collection.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
