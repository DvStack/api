import { ApiDefinition, Endpoint, HttpMethod, Route } from '../types';
import { HttpAdapter } from '../types/adapter';

type ResponseType<T extends Route<Endpoint>, K extends HttpMethod> =
	T[K] extends Endpoint<infer R> ? R['response'] : never;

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

type OmitNever<T> = {
	[K in keyof T as T[K] extends never ? never : K]: T[K];
};

type RequestOptions<
	T extends Route<Endpoint>,
	K extends HttpMethod,
	TConfig = T[K],
> =
	TConfig extends Endpoint<infer R>
		? [GetPayload<R>, GetHeaders<R>, GetSearch<R>] extends [never, never, never]
			? never
			: [
					GetPayload<R>,
					OmitNever<{
						headers: GetHeaders<R>;
						search: GetSearch<R>;
					}> extends {}
						? keyof OmitNever<{
								headers: GetHeaders<R>;
								search: GetSearch<R>;
							}> extends never
							? never
							: OmitNever<{
									headers: GetHeaders<R>;
									search: GetSearch<R>;
								}>
						: never,
				]
		: never;

type MethodParameters<
	T extends Route<Endpoint>,
	K extends HttpMethod,
	ExcludePayload extends boolean = false,
> =
	RequestOptions<T, K> extends never
		? []
		: ExcludePayload extends true
			? RequestOptions<T, K>[1] extends never
				? []
				: [options: RequestOptions<T, K>[1]]
			: RequestOptions<T, K>[0] extends never
				? RequestOptions<T, K>[1] extends never
					? []
					: [options: RequestOptions<T, K>[1]]
				: RequestOptions<T, K>[1] extends never
					? [payload: RequestOptions<T, K>[0]]
					: [
							payload: RequestOptions<T, K>[0],
							options: RequestOptions<T, K>[1],
						];

type RoutesWithMethod<TModel, K extends HttpMethod> = {
	[P in keyof TModel]: K extends keyof TModel[P] ? P : never;
}[keyof TModel];

export class UnsafeApi<
	TModel extends ApiDefinition<TAPITypes>,
	TAPITypes = Record<string, unknown>,
> {
	constructor(private readonly httpAdapter: HttpAdapter) {}

	async get<
		T extends RoutesWithMethod<TModel, 'get'>,
		TResponse = ResponseType<TModel[T], 'get'>,
	>(
		path: T,
		...opts: MethodParameters<TModel[T], 'get', true>
	): Promise<TResponse> {
		return (await this.httpAdapter.request(
			'get',
			path.toString(),
			{},
			{},
		)) as unknown as TResponse;
	}
	async post<
		T extends RoutesWithMethod<TModel, 'post'>,
		TResponse = ResponseType<TModel[T], 'post'>,
	>(path: T, ...opts: MethodParameters<TModel[T], 'post'>): Promise<TResponse> {
		return (await this.httpAdapter.request(
			'post',
			path.toString(),
			{},
			{},
		)) as unknown as TResponse;
	}
	async put<
		T extends RoutesWithMethod<TModel, 'put'>,
		TResponse = ResponseType<TModel[T], 'put'>,
	>(path: T, ...opts: MethodParameters<TModel[T], 'put'>): Promise<TResponse> {
		return (await this.httpAdapter.request(
			'put',
			path.toString(),
			{},
			{},
		)) as unknown as TResponse;
	}
	async patch<
		T extends RoutesWithMethod<TModel, 'patch'>,
		TResponse = ResponseType<TModel[T], 'patch'>,
	>(
		path: T,
		...opts: MethodParameters<TModel[T], 'patch'>
	): Promise<TResponse> {
		return (await this.httpAdapter.request(
			'patch',
			path.toString(),
			{},
			{},
		)) as unknown as TResponse;
	}
	async delete<
		T extends RoutesWithMethod<TModel, 'delete'>,
		TResponse = ResponseType<TModel[T], 'delete'>,
	>(
		path: T,
		...opts: MethodParameters<TModel[T], 'delete'>
	): Promise<TResponse> {
		return (await this.httpAdapter.request(
			'delete',
			path.toString(),
			{},
			{},
		)) as unknown as TResponse;
	}
}

type A = {
	'/api/v1/users': {
		get: Endpoint<{
			response: { id: string; name: string; active: boolean };
			payload: { a: number };
			headers: { 'x-api-key': string };
			search: { limit: number; active: boolean };
		}>;
		post: Endpoint;
	};
};

const api = new UnsafeApi<A>({} as HttpAdapter);

const a = await api.get('/api/v1/users', {
	search: { limit: 10, active: true },
	headers: { 'x-api-key': 'asf' },
});

api.post('/api/v1/users');
