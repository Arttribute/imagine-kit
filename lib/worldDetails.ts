import { z } from "zod";

export const worldDetails = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  banner_url: z.string().optional(),
  is_private: z.boolean().optional(),
  is_published: z.boolean().optional(),
  is_remixable: z.boolean().optional(),
});
