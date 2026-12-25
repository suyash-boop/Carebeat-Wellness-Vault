import type { ErrorRequestHandler, RequestHandler } from 'express';

/** The one error shape every endpoint returns. */
export type ApiErrorBody = {
  requestId: string;
  message: string;
  retryable: boolean;
  code: string;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const notFound: RequestHandler = (req, _res, next) => {
  next(new ApiError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`));
};

/** express.json() raises these for malformed or oversized bodies. */
function bodyParserError(err: unknown): ApiError | null {
  if (typeof err !== 'object' || err === null || !('type' in err)) return null;
  if (err.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON.');
  }
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
  }
  return null;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const known = err instanceof ApiError ? err : bodyParserError(err);
  const apiError =
    known ?? new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.', true);

  if (!known) {
    // Unexpected: log the error itself, never the request body (may contain health data).
    req.log.error({ err }, 'unhandled error');
  }

  const body: ApiErrorBody = {
    requestId: req.requestId,
    message: apiError.message,
    retryable: apiError.retryable,
    code: apiError.code,
  };

  res.status(apiError.status).json(body);
};
