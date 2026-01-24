import { HttpMethod, Route, ValueOrArray } from '../types';

type IsValidValue<T> = [T] extends [void | undefined]
	? false
	: [T] extends [never]
		? false
		: 0 extends 1 & T
			? false
			: [T] extends [{}]
				? [keyof T] extends [never]
					? false
					: true
				: true;

type GetPayload<R> = 'payload' extends keyof R
	? IsValidValue<R['payload']> extends true
		? R['payload']
		: never
	: never;

type GetHeaders<R> = 'headers' extends keyof R
	? IsValidValue<R['headers']> extends true
		? R['headers']
		: never
	: never;

type GetSearch<R> = 'search' extends keyof R
	? IsValidValue<R['search']> extends true
		? R['search']
		: never
	: never;

type ExtractPathParams<Path extends string> =
	Path extends `${infer _Before}:${infer Param}/${infer Rest}`
		? { [K in Param]: string } & ExtractPathParams<Rest>
		: Path extends `${infer _Before}:${infer Param}`
			? { [K in Param]: string }
			: {};

type GetParams<Path extends string> =
	ExtractPathParams<Path> extends infer P
		? [keyof P] extends [never]
			? never
			: IsValidValue<P> extends true
				? P
				: never
		: never;

type OmitNever<T> = {
	[K in keyof T as T[K] extends never ? never : K]: T[K];
};

type NeverIfInvalid<T> = IsValidValue<T> extends true ? T : never;

/**
 * Extracts the payload type for a specific HTTP method from a route definition.
 * @template T - The route definition
 * @template K - The HTTP method
 */
export type RequestPayload<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? GetPayload<R> : never;

/**
 * Extracts the request options (headers, search params, path params) for a specific HTTP method and path.
 * @template T - The route definition
 * @template K - The HTTP method
 * @template Path - The path string for extracting path parameters
 */
export type RequestOptions<
	T extends Route<Endpoint>,
	K extends HttpMethod,
	Path extends string = string,
> =
	T[K] extends Endpoint<infer R>
		? NeverIfInvalid<
				OmitNever<{
					headers: GetHeaders<R>;
					search: GetSearch<R>;
					params: GetParams<Path>;
				}>
			>
		: never;

/**
 * Helper type to conditionally spread an argument. Returns an empty array if T is never, otherwise returns a single-element array.
 * @template T - The type to conditionally spread
 */
export type SpreadArgument<T> = [T] extends [never] ? [] : [T];

/**
 * Extracts the response type for a specific HTTP method from a route definition.
 * @template T - The route definition
 * @template K - The HTTP method
 */
export type ResponseType<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? R['response'] : never;

/**
 * Extracts all route paths from the API definition that support a specific HTTP method.
 * @template TModel - The API definition
 * @template K - The HTTP method to filter by
 */
export type RoutesWithMethod<TModel, K extends HttpMethod> = {
	[P in keyof TModel]: K extends keyof TModel[P] ? P : never;
}[keyof TModel];

/**
 * Extracts the payload type from the response for a specific HTTP method.
 * @template T - The route definition
 * @template K - The HTTP method
 */
export type ResponsePayload<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? R['payload'] : never;

type EndpointDefinition = {
	response?: unknown;
	payload?: unknown;
	headers?: Record<string, string | number | boolean>;
	search?: Record<string, ValueOrArray<string | number | boolean>>;
};

/**
 * Defines the structure of an API endpoint including response, payload, headers, and search parameters.
 * @template T - The endpoint definition object
 */
export type Endpoint<T extends EndpointDefinition = object> = T;

/**
 * Defines the complete API structure with all routes and their supported HTTP methods.
 * @template T - The API routes object
 */
export type ApiDefinition<T = object> = {
	[K in keyof T]: Route<Endpoint>;
};
