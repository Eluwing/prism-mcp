import { z } from "zod";

import { BarChartRaceInputSchema } from "./schema";

export const BarChartRaceRenderResultSchema = z
  .object({
    type: z.literal("graphic_render"),
    status: z.literal("ready"),
    template: z.literal("bar_chart_race"),
    output: z.literal("webpage"),
    title: z.string(),
    theme: z.enum(["default", "dark"]),
    uiResourceUri: z.string().startsWith("ui://"),
    data: BarChartRaceInputSchema
  })
  .strict();

export type BarChartRaceRenderResult = z.infer<typeof BarChartRaceRenderResultSchema>;
