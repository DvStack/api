interface RequestOptions<TBody = any> {
	url: string;
	method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
	headers?: Record<string, string>;
	body?: TBody;
}

export interface RestAdapter {
	request: <T, TBody>(config: RequestOptions<TBody>) => Promise<T>;
	registerInterceptors;
	intercept?: {
		request?: (
			config: RequestOptions,
		) => RequestOptions | Promise<RequestOptions>;
	};
	clearInterceptors?: () => void;
}
