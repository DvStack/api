import { HttpAdapter } from '../adapter';
import {
	ApiDefinition,
	RequestOptions,
	RequestPayload,
	ResponseType,
	RoutesWithMethod,
	SpreadArgument,
} from './types';

/**
 * Type-safe API client that provides methods for making HTTP requests with path parameters, search parameters, and headers.
 * @template TModel - The API definition that describes all available routes and their methods
 * @template TAPITypes - The types for the API routes (defaults to Record<string, unknown>)
 * @example
 * ```typescript
 * type MyApi = ApiDefinition<{
 *   '/users': {
 *     get: Endpoint<{ response: User[] }>;
 *     post: Endpoint<{ response: User; payload: CreateUserDto }>;
 *   };
 *   '/users/:userId': {
 *     get: Endpoint<{ response: User }>;
 *     put: Endpoint<{ response: User; payload: UpdateUserDto }>;
 *     delete: Endpoint<{ response: void }>;
 *   };
 * }>;
 *
 * const adapter = new MyHttpAdapter('https://api.example.com', {});
 * const api = new UnsafeApi<MyApi>(adapter);
 *
 * // GET request
 * const users = await api.get('/users');
 *
 * // POST request with payload
 * const newUser = await api.post('/users', { name: 'John', email: 'john@example.com' });
 *
 * // GET with path parameters
 * const user = await api.get('/users/:userId', { params: { userId: '123' } });
 *
 * // DELETE with path parameters
 * await api.delete('/users/:userId', { params: { userId: '123' } });
 * ```
 */
export class UnsafeApi<
	TModel extends ApiDefinition<TAPITypes>,
	TAPITypes = Record<string, unknown>,
> {
	/**
	 * Creates a new UnsafeApi instance.
	 * @param httpAdapter - The HTTP adapter to use for making requests
	 */
	constructor(private readonly httpAdapter: HttpAdapter) {}

	/**
	 * Builds a path by replacing path parameters with their values.
	 * @param path - The path template with parameter placeholders (e.g., "/users/:userId")
	 * @param params - Optional object containing parameter values
	 * @returns The path with parameters replaced
	 * @private
	 */
	private buildPath(path: string, params?: Record<string, string>): string {
		if (!params) return path;
		return Object.entries(params).reduce(
			(acc, [key, value]) => acc.replace(`:${key}`, encodeURIComponent(value)),
			path,
		);
	}

	/**
	 * Extracts request configuration (params, search, headers) from the options argument.
	 * @param opts - Array of options passed to the HTTP method
	 * @returns Object containing params, search, and headers
	 * @private
	 */
	private getRequestConfig(opts: unknown[]) {
		const options = opts[0];
		const params = (
			options && typeof options === 'object' && 'params' in options
				? options.params
				: {}
		) as Record<string, string>;
		const search = (
			options && typeof options === 'object' && 'search' in options
				? options.search
				: {}
		) as Record<string, string>;
		const headers = (
			options && typeof options === 'object' && 'headers' in options
				? options.headers
				: {}
		) as Record<string, string>;

		return { params, search, headers };
	}

	/**
	 * Performs a GET request to the specified path.
	 * @template T - The route path from the API definition
	 * @template TResponse - The expected response type
	 * @param path - The API endpoint path
	 * @param opts - Optional request options including headers, search params, and path params
	 * @returns Promise resolving to the response data
	 */
	async get<
		T extends RoutesWithMethod<TModel, 'get'>,
		TResponse = ResponseType<TModel[T], 'get'>,
	>(
		path: T,
		...opts: SpreadArgument<RequestOptions<TModel[T], 'get', T & string>>
	): Promise<TResponse> {
		const { headers, params, search } = this.getRequestConfig(opts);

		return this.httpAdapter.request<TResponse>(
			'get',
			this.buildPath(path.toString(), params),
			undefined,
			search,
			headers,
		);
	}

	/**
	 * Performs a POST request to the specified path with a payload.
	 * @template T - The route path from the API definition
	 * @template TPayload - The type of the request payload
	 * @template TResponse - The expected response type
	 * @param path - The API endpoint path
	 * @param payload - The request body data
	 * @param opts - Optional request options including headers, search params, and path params
	 * @returns Promise resolving to the response data
	 */
	async post<
		T extends RoutesWithMethod<TModel, 'post'>,
		TPayload = RequestPayload<TModel[T], 'post'>,
		TResponse = ResponseType<TModel[T], 'post'>,
	>(
		path: T,
		payload: TPayload,
		...opts: SpreadArgument<RequestOptions<TModel[T], 'post', T & string>>
	): Promise<TResponse> {
		const { headers, params, search } = this.getRequestConfig(opts);
		return this.httpAdapter.request<TResponse>(
			'post',
			this.buildPath(path.toString(), params),
			payload,
			search,
			headers,
		);
	}

	/**
	 * Performs a PUT request to the specified path with a payload.
	 * @template T - The route path from the API definition
	 * @template TPayload - The type of the request payload
	 * @template TResponse - The expected response type
	 * @param path - The API endpoint path
	 * @param payload - The request body data
	 * @param opts - Optional request options including headers, search params, and path params
	 * @returns Promise resolving to the response data
	 */
	async put<
		T extends RoutesWithMethod<TModel, 'put'>,
		TPayload = RequestPayload<TModel[T], 'put'>,
		TResponse = ResponseType<TModel[T], 'put'>,
	>(
		path: T,
		payload: TPayload,
		...opts: SpreadArgument<RequestOptions<TModel[T], 'put', T & string>>
	): Promise<TResponse> {
		const { headers, params, search } = this.getRequestConfig(opts);
		return this.httpAdapter.request<TResponse>(
			'put',
			this.buildPath(path.toString(), params),
			payload,
			search,
			headers,
		);
	}

	/**
	 * Performs a PATCH request to the specified path with an optional payload.
	 * @template T - The route path from the API definition
	 * @template TPayload - The type of the request payload
	 * @template TResponse - The expected response type
	 * @param path - The API endpoint path
	 * @param payload - Optional request body data
	 * @param opts - Optional request options including headers, search params, and path params
	 * @returns Promise resolving to the response data
	 */
	async patch<
		T extends RoutesWithMethod<TModel, 'patch'>,
		TPayload = RequestPayload<TModel[T], 'patch'>,
		TResponse = ResponseType<TModel[T], 'patch'>,
	>(
		path: T,
		payload?: TPayload,
		...opts: SpreadArgument<RequestOptions<TModel[T], 'patch', T & string>>
	): Promise<TResponse> {
		const { headers, params, search } = this.getRequestConfig(opts);
		return this.httpAdapter.request<TResponse>(
			'patch',
			this.buildPath(path.toString(), params),
			payload,
			search,
			headers,
		);
	}

	/**
	 * Performs a DELETE request to the specified path.
	 * @template T - The route path from the API definition
	 * @template TResponse - The expected response type
	 * @param path - The API endpoint path
	 * @param opts - Optional request options including headers, search params, and path params
	 * @returns Promise resolving to the response data
	 */
	async delete<
		T extends RoutesWithMethod<TModel, 'delete'>,
		TResponse = ResponseType<TModel[T], 'delete'>,
	>(
		path: T,
		...opts: SpreadArgument<RequestOptions<TModel[T], 'delete', T & string>>
	): Promise<TResponse> {
		const { headers, params, search } = this.getRequestConfig(opts);
		return this.httpAdapter.request<TResponse>(
			'delete',
			this.buildPath(path.toString(), params),
			undefined,
			search,
			headers,
		);
	}
}
