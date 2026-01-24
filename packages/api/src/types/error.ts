import { RequestConfig } from './common';

/**
 * Custom error class for API errors that includes HTTP status, headers, and request context.
 * @template TResponse - The type of the error response data
 * @example
 * ```typescript
 * try {
 *   const response = await api.get('/users/123');
 * } catch (error) {
 *   if (error instanceof ApiError) {
 *     console.error('API Error:', error.status);
 *     console.error('Request URL:', error.request.url);
 *     console.error('Response data:', error.data);
 *     console.error('Headers:', error.headers);
 *   }
 * }
 * ```
 */
export class ApiError<TResponse = unknown> extends Error {
	/**
	 * Creates a new ApiError instance.
	 * @param status - HTTP status code of the error response
	 * @param headers - Response headers from the failed request
	 * @param request - The request configuration that resulted in the error
	 * @param data - Optional response data from the error
	 * @param rawError - The original error object that caused this API error
	 */
	constructor(
		public readonly status: number,
		public readonly headers: Record<string, string | string[]>,
		public readonly request: RequestConfig,
		public readonly data?: TResponse,
		public readonly rawError: unknown = null,
	) {
		super(`API Error: ${status}`);
		this.name = 'ApiError';
		Object.setPrototypeOf(this, ApiError.prototype);
	}
}
