/**
 * Supported HTTP methods for API requests.
 */
export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

/**
 * Represents a route that can have handlers for different HTTP methods.
 * @template T - The type of the endpoint definition
 */
export type Route<T> = Partial<Record<HttpMethod, T>>;

/**
 * Represents a value that can be either a single value or an array of values.
 * @template T - The type of the value
 */
export type ValueOrArray<T> = T | T[];

/**
 * Configuration object for HTTP requests.
 */
export type RequestConfig = {
	/** The HTTP method to use for the request */
	method: HttpMethod;
	/** The complete URL for the request */
	url: string;
	/** Optional request body payload */
	payload?: unknown;
	/** HTTP headers to include in the request */
	headers: Record<string, string | number | boolean>;
	/** Optional query string parameters */
	search?: Record<string, ValueOrArray<string | number | boolean>>;
};
