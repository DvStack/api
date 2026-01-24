import {
	ApiError,
	HttpAdapter,
	RequestConfig,
	ResponseConfig,
} from '@dvstack/api';

/**
 * HTTP adapter implementation using the Fetch API.
 * Extends the base HttpAdapter to provide HTTP request functionality using the native fetch API.
 */
export class FetchAdapter extends HttpAdapter {
	/**
	 * Executes an HTTP request using the Fetch API.
	 * Constructs the URL with search parameters, sends the request with the specified method,
	 * headers, and payload, then returns the parsed JSON response.
	 *
	 * @template T - The expected type of the response data
	 * @param config - The request configuration including URL, method, headers, search params, and payload
	 * @returns A promise that resolves to the response configuration with status, data, and headers
	 * @throws {Response} Throws the Response object if the request fails (!response.ok)
	 */
	protected async executeRequest<T>(
		config: RequestConfig,
	): Promise<ResponseConfig<T>> {
		const url = new URL(config.url);
		if (config.search) {
			Object.entries(config.search).forEach(([key, value]) => {
				const values = Array.isArray(value) ? value : [value];
				values.forEach((v) => url.searchParams.append(key, String(v)));
			});
		}
		const response = await fetch(url.toString(), {
			method: config.method.toUpperCase(),
			headers: config.headers as Record<string, string>,
			body: config.payload ? JSON.stringify(config.payload) : undefined,
		});
		if (!response.ok) {
			throw response;
		}
		const data = await response.json();

		return {
			request: config,
			status: response.status,
			data,
			headers: Object.fromEntries(response.headers.entries()),
		};
	}
	/**
	 * Converts an error from the Fetch API into an ApiError instance.
	 * If the error is a Response object, it extracts the status, headers, and attempts to parse
	 * the error data from the response body. Otherwise, creates an ApiError with status 0.
	 *
	 * @param err - The error object, typically a Response from a failed fetch request
	 * @param req - The original request configuration
	 * @returns A promise that resolves to an ApiError instance
	 */
	protected async getApiError(
		err: unknown,
		req: RequestConfig,
	): Promise<ApiError> {
		if (err instanceof Response) {
			const errorData = await err.json().catch(() => null);
			return new ApiError(
				err.status,
				Object.fromEntries(err.headers.entries()),
				req,
				errorData,
				err,
			);
		}
		return new ApiError(0, {}, req, undefined, err);
	}
}
