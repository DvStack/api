import { HttpMethod, RequestConfig } from './types/common';
import { ApiError } from './types/error';

export type ResponseConfig<T = unknown> = {
	request: RequestConfig;
	status: number;
	data: T;
	headers: Record<string, string | number | boolean>;
};

export type AdapterOptions = {
	intercept?: {
		request?: (req: RequestConfig) => Promise<RequestConfig>;
		response?: (res: ResponseConfig) => Promise<ResponseConfig>;
		error?: (error: ApiError) => Promise<ApiError>;
	};
};

export abstract class HttpAdapter {
	constructor(
		private readonly baseUrl: string,
		private readonly options: AdapterOptions,
	) {}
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
			let apiError = this.getApiError(err, requestConfig);
			if (this.options.intercept?.error) {
				apiError = await this.options.intercept.error(apiError);
			}
			throw apiError;
		}
	}

	protected abstract executeRequest<T>(
		config: RequestConfig,
	): Promise<ResponseConfig<T>>;

	protected abstract getApiError(err: unknown, req: RequestConfig): ApiError;
}
