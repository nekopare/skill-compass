export interface CliErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export function formatCliError(error: unknown): CliErrorBody {
  return {
    error: {
      code: "SKILL_COMPASS_ERROR",
      message: error instanceof Error ? error.message : String(error),
    },
  };
}
