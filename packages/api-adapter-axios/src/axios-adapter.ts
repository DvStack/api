import {
	AdapterOptions,
	ApiError,
	HttpAdapter,
	RequestConfig,
	ResponseConfig,
} from '@dvstack/api';
import axios, { AxiosResponse } from 'axios';

export class AxiosAdapter extends HttpAdapter {
	private readonly axiosInstance = axios.create();
	constructor(baseUrl: string, options: AdapterOptions) {
		super(baseUrl, options);
	}
	protected executeRequest<T>(
		config: RequestConfig,
	): Promise<ResponseConfig<T>> {
		const { headers, method, url, payload, search } = config;
		return this.axiosInstance
			.request<unknown, AxiosResponse<T>>({
				url: new URL(url).toString(),
				params: search,
				data: payload,
				method,
				headers,
			})
			.then((res) => {
				const { data, status, headers: responseHeaders } = res;
				const headers: Record<string, string> = {};
				Object.entries(responseHeaders).forEach(([key, value]) => {
					headers[key] = value;
				});
				return {
					data,
					status,
					headers,
					request: config,
				};
			});
	}
	protected async getApiError(
		err: unknown,
		req: RequestConfig,
	): Promise<ApiError> {
		if (!axios.isAxiosError(err) || !err.response)
			return new ApiError(0, {}, req, undefined, err);

		const { status, data, headers: responseHeaders } = err.response;
		const headers: Record<string, string> = {};
		Object.entries(responseHeaders).forEach(([key, value]) => {
			headers[key] = value;
		});
		return new ApiError(status, headers, req, data);
	}
}
