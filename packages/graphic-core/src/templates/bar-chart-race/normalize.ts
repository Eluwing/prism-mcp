import { BarChartRaceInputSchema } from "./schema";
import type { BarChartRaceInput } from "./types";

export const normalizeBarChartRaceInput = (
  input: unknown
): BarChartRaceInput => BarChartRaceInputSchema.parse(input);

