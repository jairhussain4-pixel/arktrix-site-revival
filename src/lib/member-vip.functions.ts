import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

export const getMemberVip = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: z.string().min(1).max(600) }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { confirmedMemberVip } = await import("./member-vip.server");
    return confirmedMemberVip(data.token);
  });