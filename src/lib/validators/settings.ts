import { z } from "zod";
import { isValidTimezone } from "@/lib/dates";

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM")
  .nullable()
  .optional()
  .or(z.literal("").transform(() => null));

export const settingsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
  timezone: z
    .string()
    .refine((tz) => isValidTimezone(tz), "Unknown timezone")
    .optional(),
  morningReminder: time,
  nightReminder: time,
});
