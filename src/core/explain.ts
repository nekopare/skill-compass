import { rankSkills } from "./rank.js";
import type { RankOptions, RankResult } from "../types/index.js";

export function explainRanking(options: RankOptions): RankResult {
  return rankSkills(options);
}
