import { HttpMethod, RequestConfig } from './types/common';
import { ApiError } from './types/error';

/**
 * Configuration object representing the HTTP response.
 * @template T - The type of the response data
 */
export type ResponseConfig<T = unknown> = {
	/** The original request configuration */
	request: RequestConfig;
	/** HTTP status code of the response */
	status: number;
	/** The response data */
	data: T;
	/** Response headers */
	headers: Record<string, string | number | boolean>;
};

/**
 * Options for configuring HTTP adapter behavior including request/response/error interceptors.
 */
export type AdapterOptions = {
	/** Optional interceptors for requests, responses, and errors */
	intercept?: {
		/** Interceptor called before a request is executed */
		request?: (req: RequestConfig) => Promise<RequestConfig>;
		/** Interceptor called after a successful response */
		response?: (res: ResponseConfig) => Promise<ResponseConfig>;
		/** Interceptor called when an error occurs */
		error?: (error: ApiError) => Promise<ApiError>;
	};
};

/**
 * Abstract base class for HTTP adapters that handles request orchestration with interceptors.
 * Concrete implementations must provide executeRequest and getApiError methods.
 * @example
 * ```typescript
 * class FetchAdapter extends HttpAdapter {
 *   protected async executeRequest<T>(config: RequestConfig): Promise<ResponseConfig<T>> {
 *     const url = new URL(config.url);
 *     if (config.search) {
 *       Object.entries(config.search).forEach(([key, value]) => {
 *         const values = Array.isArray(value) ? value : [value];
 *         values.forEach(v => url.searchParams.append(key, String(v)));
 *       });
 *     }
 *
 *     const response = await fetch(url.toString(), {
 *       method: config.method.toUpperCase(),
 *       headers: config.headers as Record<string, string>,
 *       body: config.payload ? JSON.stringify(config.payload) : undefined,
 *     });
 *
 *     const data = await response.json();
 *     return {
 *       request: config,
 *       status: response.status,
 *       data,
 *       headers: Object.fromEntries(response.headers.entries()),
 *     };
 *   }
 *
 *   protected getApiError(err: unknown, req: RequestConfig): ApiError {
 *     if (err instanceof Response) {
 *       return new ApiError(
 *         err.status,
 *         Object.fromEntries(err.headers.entries()),
 *         req
 *       );
 *     }
 *     return new ApiError(0, {}, req, undefined, err);
 *   }
 * }
 *
 * // Usage with interceptors
 * const adapter = new FetchAdapter('https://api.example.com', {
 *   intercept: {
 *     request: async (req) => {
 *       req.headers['Authorization'] = 'Bearer token';
 *       return req;
 *     },
 *     response: async (res) => {
 *       console.log('Response received:', res.status);
 *       return res;
 *     },
 *     error: async (error) => {
 *       console.error('Request failed:', error.message);
 *       throw error;
 *     },
 *   },
 * });
 * ```
 */
export abstract class HttpAdapter {
	/**
	 * Creates a new HttpAdapter instance.
	 * @param baseUrl - The base URL for all requests
	 * @param options - Configuration options including interceptors
	 */
	constructor(
		private readonly baseUrl: string,
		private readonly options: AdapterOptions,
	) {}
	/**
	 * Executes an HTTP request with interceptor support.
	 * @template TResponse - The expected response data type
	 * @template TPayload - The request payload type
	 * @param method - The HTTP method to use
	 * @param path - The path relative to the base URL
	 * @param payload - The request body payload
	 * @param search - Query string parameters
	 * @param headers - HTTP headers
	 * @returns Promise resolving to the response data
	 * @throws {ApiError} When the request fails
	 */
	async request<TResponse = unknown, TPayload = unknown>(
		method: HttpMethod,
		path: string,
		payload: TPayload,
		search: NonNullable<RequestConfig['search']>,
		headers: NonNullable<RequestConfig['headers']>,
	): Promise<TResponse> {
		let requestConfig: RequestConfig = {
			method,
			headers,
			url: new URL(path, this.baseUrl).toString(),
			payload,
			search,
		};
		try {
			if (this.options.intercept?.request) {
				requestConfig = await this.options.intercept.request(requestConfig);
			}
			let response = await this.executeRequest<TResponse>(requestConfig);
			if (this.options.intercept?.response) {
				response = (await this.options.intercept.response(
					response,
				)) as ResponseConfig<TResponse>;
			}
			return response.data;
		} catch (err) {
			let apiError = await Promise.resolve(
				this.getApiError(err, requestConfig),
			).catch(() => new ApiError(0, {}, requestConfig, undefined, err));
			if (this.options.intercept?.error) {
				apiError = await this.options.intercept.error(apiError);
			}
			throw apiError;
		}
	}

	/**
	 * Executes the actual HTTP request. Must be implemented by concrete adapter classes.
	 * @template T - The expected response data type
	 * @param config - The request configuration
	 * @returns Promise resolving to the complete response configuration
	 * @protected
	 */
	protected abstract executeRequest<T>(
		config: RequestConfig,
	): Promise<ResponseConfig<T>>;

	/**
	 * Converts an error into an ApiError. Must be implemented by concrete adapter classes.
	 * @param err - The original error
	 * @param req - The request configuration that caused the error
	 * @returns A promise that resolves to an ApiError instance
	 * @protected
	 */
	protected abstract getApiError(
		err: unknown,
		req: RequestConfig,
	): Promise<ApiError>;
}
