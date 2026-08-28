import { z } from "zod";

import { BarChartRaceInputSchema } from "./schema";

/**
 * What the renderer will actually play. `data.durationSeconds` is what the caller asked
 * for; this is what survived clamping, so the two can differ.
 */
export const BarChartRacePacingSchema = z
  .object({
    requestedSeconds: z.number().int().optional(),
    playthroughMs: z.number().int().nonnegative(),
    frameDurationMs: z.number().int().positive()
  })
  .strict();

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
    data: BarChartRaceInputSchema,
    pacing: BarChartRacePacingSchema
  })
  .strict();

export type BarChartRacePacing = z.infer<typeof BarChartRacePacingSchema>;
export type BarChartRaceRenderRequest = z.infer<typeof BarChartRaceRenderRequestSchema>;
export type BarChartRaceRenderResult = z.infer<typeof BarChartRaceRenderResultSchema>;
