import { HttpMethod } from './common';

type ValueOrArray<T> = T | T[];

type RequestConfig = {
	url: string;
	payload?: unknown;
	headers: Record<string, string | number | boolean>;
	search?: Record<string, ValueOrArray<string | number | boolean>>;
};

type ResponseConfig = {
	status: number;
	data: unknown;
	headers: Record<string, string | number | boolean>;
};

export type AdapterOptions = {
	intercept?: {
		request?: (req: RequestConfig) => Promise<RequestConfig>;
		response?: (res: ResponseConfig) => Promise<ResponseConfig>;
		error?: (error: unknown) => Promise<unknown>;
	};
};

export abstract class HttpAdapter {
	constructor(
		private readonly baseUrl: string,
		private readonly options: AdapterOptions,
	) {}
	abstract request: (
		method: HttpMethod,
		path: string,
		search: Record<string, ValueOrArray<string | number | boolean>>,
		headers: Record<string, string | number | boolean>,
	) => Promise<unknown>;
}
