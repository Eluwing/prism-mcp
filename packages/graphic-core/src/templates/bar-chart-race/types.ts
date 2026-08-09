import type { z } from "zod";
import type {
  BarChartRaceFrameItemSchema,
  BarChartRaceFrameSchema,
  BarChartRaceInputSchema
} from "./schema";

export type BarChartRaceFrameItem = z.infer<typeof BarChartRaceFrameItemSchema>;
export type BarChartRaceFrame = z.infer<typeof BarChartRaceFrameSchema>;
export type BarChartRaceInput = z.infer<typeof BarChartRaceInputSchema>;

