import { NextResponse } from 'next/server';

export type BackendErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'DATABASE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export class BackendError extends Error {
  readonly code: BackendErrorCode;
  readonly status: number;
  readonly retryAfterSec?: number;

  constructor(
    code: BackendErrorCode,
    message: string,
    status: number,
    options?: { cause?: unknown; retryAfterSec?: number }
  ) {
    super(message, options?.cause ? { cause: options.cause } : undefined);
    this.name = 'BackendError';
    this.code = code;
    this.status = status;
    this.retryAfterSec = options?.retryAfterSec;
  }
}

export function logBackendError(context: string, error: unknown): void {
  if (error instanceof BackendError) {
    console.error(`[backend:${context}] ${error.code} (${error.status}): ${error.message}`, {
      cause: error.cause instanceof Error ? error.cause.message : undefined,
    });
    return;
  }

  console.error(
    `[backend:${context}] Unexpected error:`,
    error instanceof Error ? error.message : String(error)
  );
}

/**
 * Converts any error into a safe, consistent JSON HTTP response without leaking
 * internal stack traces, credentials, or database structure.
 */
export function toSafeErrorResponse(
  context: string,
  error: unknown
): NextResponse {
  logBackendError(context, error);

  if (error instanceof BackendError) {
    const headers: Record<string, string> = {};
    if (error.retryAfterSec && error.retryAfterSec > 0) {
      headers['Retry-After'] = String(error.retryAfterSec);
    }
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
      },
      { status: error.status, headers }
    );
  }

  return NextResponse.json(
    {
      error: 'An unexpected server error occurred. Please try again later.',
      code: 'INTERNAL_ERROR' as BackendErrorCode,
    },
    { status: 500 }
  );
}
