import { HttpAdapter } from '../types';
import {
	ApiDefinition,
	RequestOptions,
	RequestPayload,
	ResponseType,
	RoutesWithMethod,
	SpreadArgument,
} from './types';

export class UnsafeApi<
	TModel extends ApiDefinition<TAPITypes>,
	TAPITypes = Record<string, unknown>,
> {
	constructor(private readonly httpAdapter: HttpAdapter) {}

	private buildPath(path: string, params?: Record<string, string>): string {
		if (!params) return path;
		return Object.entries(params).reduce(
			(acc, [key, value]) => acc.replace(`:${key}`, encodeURIComponent(value)),
			path,
		);
	}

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
