import { z } from "zod";

export const trimmedString = (maxLength: number) =>
  z.string().trim().min(1).max(maxLength);

export const trimmedOptionalString = (maxLength: number) =>
  z.string().trim().min(1).max(maxLength).optional();

