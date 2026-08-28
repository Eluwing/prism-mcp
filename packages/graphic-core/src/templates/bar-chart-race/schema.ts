import { z } from "zod";
import { trimmedOptionalString, trimmedString } from "../../shared/schema-utils";

export const BarChartRaceFrameItemSchema = z
  .object({
    label: trimmedString(40),
    value: z.number().finite(),
    displayValue: trimmedOptionalString(40)
  })
  .strict();

export const BarChartRaceFrameSchema = z
  .object({
    timestamp: trimmedString(32),
    items: z.array(BarChartRaceFrameItemSchema).min(1).max(50)
  })
  .strict()
  .superRefine((frame, ctx) => {
    const seenLabels = new Set<string>();

    for (const [index, item] of frame.items.entries()) {
      if (seenLabels.has(item.label)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["items", index, "label"],
          message: `Duplicate label "${item.label}" in the same frame.`
        });
        continue;
      }

      seenLabels.add(item.label);
    }
  });

export const BarChartRaceInputSchema = z
  .object({
    title: trimmedString(80),
    subtitle: trimmedOptionalString(120),
    timeAxis: trimmedString(32),
    unit: trimmedOptionalString(16),
    summary: trimmedOptionalString(280),
    durationSeconds: z
      .number()
      .int()
      .min(5)
      .max(600)
      .optional()
      .describe(
        "How long one playthrough should take, in seconds. Omit to let the renderer " +
          "pace the race automatically. Set it when the data needs a different tempo: " +
          "a dense series that deserves a slower read, or a short series to finish " +
          "quickly. The renderer divides this across the frames and clamps the result, " +
          "so very short or very long requests may be adjusted."
      ),
    topN: z.number().int().min(1).max(20).default(10),
    theme: z.enum(["default", "dark"]).default("default"),
    highlightLabel: trimmedOptionalString(40),
    frames: z.array(BarChartRaceFrameSchema).min(1).max(240)
  })
  .strict()
  .superRefine((input, ctx) => {
    const seenTimestamps = new Set<string>();
    const availableLabels = new Set<string>();

    for (const [frameIndex, frame] of input.frames.entries()) {
      if (seenTimestamps.has(frame.timestamp)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["frames", frameIndex, "timestamp"],
          message: `Duplicate timestamp "${frame.timestamp}".`
        });
      } else {
        seenTimestamps.add(frame.timestamp);
      }

      for (const item of frame.items) {
        availableLabels.add(item.label);
      }
    }

    if (input.highlightLabel && !availableLabels.has(input.highlightLabel)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["highlightLabel"],
        message: `highlightLabel "${input.highlightLabel}" must match one of the frame item labels.`
      });
    }
  });

