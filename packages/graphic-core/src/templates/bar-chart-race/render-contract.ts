import { z } from "zod";

import { BarChartRaceInputSchema } from "./schema";

export const BarChartRaceRenderRequestSchema = z
  .object({
    template: z.literal("bar_chart_race").default("bar_chart_race"),
    data: BarChartRaceInputSchema,
    output: z.literal("webpage").default("webpage")
  })
  .strict();

export const BarChartRaceRenderResultSchema = z
  .object({
    type: z.literal("graphic_render"),
    status: z.literal("ready"),
    template: z.literal("bar_chart_race"),
    output: z.literal("webpage"),
    title: z.string(),
    theme: z.enum(["default", "dark"]),
    uiResourceUri: z.literal("ui://prism/bar-chart-race"),
    data: BarChartRaceInputSchema
  })
  .strict();

export type BarChartRaceRenderRequest = z.infer<typeof BarChartRaceRenderRequestSchema>;
export type BarChartRaceRenderResult = z.infer<typeof BarChartRaceRenderResultSchema>;
