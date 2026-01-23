export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

export type Route<T> = Partial<Record<HttpMethod, T>>;

export type ValueOrArray<T> = T | T[];

export type RequestConfig = {
	method: HttpMethod;
	url: string;
	payload?: unknown;
	headers: Record<string, string | number | boolean>;
	search?: Record<string, ValueOrArray<string | number | boolean>>;
};
