import { captureException } from "@/lib/sentry";

export class APIError extends Error {
  code: string;
  details: unknown;

  constructor(message: string, code: string, details: unknown) {
    super(message);
    this.name = "APIError";
    this.code = code;
    this.details = details;
  }
}

type SupabaseLikeError = { message?: string; code?: string; details?: unknown; hint?: string };

// wraps a supabase error and reports it to sentry
export function handleSupabaseError(
  error: SupabaseLikeError,
  context: Record<string, unknown> = {},
) {
  const apiError = new APIError(
    error.message || "An error occurred",
    error.code || "UNKNOWN",
    error.details || {},
  );

  captureException(apiError, {
    tags: {
      errorType: "supabase",
      errorCode: error.code || "UNKNOWN",
      operation: context.operation as string | undefined,
    },
    contexts: { supabase: { ...context, hint: error.hint, details: error.details } },
  });

  if (import.meta.env.DEV) {
    console.error("Supabase Error:", { error: apiError, context, originalError: error });
  }
  return apiError;
}

const FRIENDLY: Record<string, string> = {
  PGRST116: "No data found. Please try again.",
  PGRST301: "You do not have permission to access this resource.",
  NETWORK_ERROR: "Network error. Please check your internet connection.",
  "23505": "This item already exists.",
  "23503": "Cannot complete this action due to related data.",
};

export function getUserFriendlyMessage(error: Error) {
  if (error instanceof APIError && FRIENDLY[error.code]) return FRIENDLY[error.code];
  return error.message || "An unexpected error occurred.";
}
