import { RequestConfig } from './common';

export class ApiError<TResponse = unknown> extends Error {
	constructor(
		public readonly status: number,
		public readonly headers: Record<string, string | string[]>,
		public readonly request: RequestConfig,
		public readonly data?: TResponse,
		public readonly rawError: unknown = null,
	) {
		super(`API Error: ${status}`);
		this.name = 'ApiError';
		Object.setPrototypeOf(this, ApiError.prototype);
	}
}
