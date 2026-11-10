import { z } from "zod";

import { requiredText } from "@/shared/lib/validation";

export const inquirySchema = z.object({
  message: requiredText("Write a message to the trader.", 4000),
});

export type InquiryValues = z.infer<typeof inquirySchema>;
