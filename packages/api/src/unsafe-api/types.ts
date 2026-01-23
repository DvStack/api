import { HttpMethod, Route } from '../types';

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

export type RequestPayload<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? GetPayload<R> : never;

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

export type SpreadArgument<T> = [T] extends [never] ? [] : [T];

export type ResponseType<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? R['response'] : never;

export type RoutesWithMethod<TModel, K extends HttpMethod> = {
	[P in keyof TModel]: K extends keyof TModel[P] ? P : never;
}[keyof TModel];

export type ResponsePayload<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? R['payload'] : never;

type ValueOrArray<T> = T | T[];
type EndpointDefinition = {
	response?: unknown;
	payload?: unknown;
	headers?: Record<string, string | number | boolean>;
	search?: Record<string, ValueOrArray<string | number | boolean>>;
};

export type Endpoint<T extends EndpointDefinition = object> = T;

export type ApiDefinition<T = object> = {
	[K in keyof T]: Route<Endpoint>;
};
