export class WatobotApiError extends Error {
  public statusCode?: number;
  public errorCode: string;
  public isAuthError: boolean;
  public isRateLimit: boolean;
  public isRetryable: boolean;
  public details?: any;

  constructor(message: string, statusCode?: number, errorCode = 'PROVIDER_ERROR', details?: any) {
    super(message);
    this.name = 'WatobotApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;

    this.isAuthError = statusCode === 401 || statusCode === 403;
    this.isRateLimit = statusCode === 429;
    this.isRetryable = statusCode === 429 || (statusCode !== undefined && statusCode >= 500 && statusCode <= 599);
  }
}
