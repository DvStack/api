import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HttpAdapter, ResponseConfig } from './adapter';
import { RequestConfig } from './types/common';
import { ApiError } from './types/error';

class TestAdapter extends HttpAdapter {
	executeRequest = vi.fn() as any;
	getApiError = vi.fn() as any;
}

describe('HttpAdapter', () => {
	let adapter: TestAdapter;
	const baseUrl = 'https://api.example.com';

	beforeEach(() => {
		adapter = new TestAdapter(baseUrl, {});
	});

	describe('request method', () => {
		it('should execute a basic GET request successfully', async () => {
			const mockData = { id: '1', name: 'Test' };
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: mockData,
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			const result = await adapter.request('get', '/users', undefined, {}, {});

			expect(result).toEqual(mockData);
			expect(adapter.executeRequest).toHaveBeenCalledWith({
				method: 'get',
				url: 'https://api.example.com/users',
				payload: undefined,
				search: {},
				headers: {},
			});
		});

		it('should execute a POST request with payload', async () => {
			const payload = { name: 'John', email: 'john@example.com' };
			const mockData = { id: '1', name: 'John', email: 'john@example.com' };
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 201,
				data: mockData,
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			const result = await adapter.request('post', '/users', payload, {}, {});

			expect(result).toEqual(mockData);
			expect(adapter.executeRequest).toHaveBeenCalledWith({
				method: 'post',
				url: 'https://api.example.com/users',
				payload,
				search: {},
				headers: {},
			});
		});

		it('should include search parameters in request config', async () => {
			const search = { page: 1, limit: 10, filters: ['active', 'verified'] };
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: [],
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			await adapter.request('get', '/users', undefined, search, {});

			expect(adapter.executeRequest).toHaveBeenCalledWith({
				method: 'get',
				url: 'https://api.example.com/users',
				payload: undefined,
				search,
				headers: {},
			});
		});

		it('should include headers in request config', async () => {
			const headers = {
				'Content-Type': 'application/json',
				Authorization: 'Bearer token123',
				'X-Custom-Header': 'custom-value',
			};
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			await adapter.request('get', '/users', undefined, {}, headers);

			expect(adapter.executeRequest).toHaveBeenCalledWith({
				method: 'get',
				url: 'https://api.example.com/users',
				payload: undefined,
				search: {},
				headers,
			});
		});

		it('should correctly build URL with baseUrl and path', async () => {
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			await adapter.request('get', '/api/v1/users/123', undefined, {}, {});

			expect(adapter.executeRequest).toHaveBeenCalledWith(
				expect.objectContaining({
					url: 'https://api.example.com/api/v1/users/123',
				}),
			);
		});

		it('should handle different HTTP methods', async () => {
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			const methods: Array<'get' | 'post' | 'put' | 'patch' | 'delete'> = [
				'get',
				'post',
				'put',
				'patch',
				'delete',
			];

			for (const method of methods) {
				await adapter.request(method, '/test', undefined, {}, {});
				expect(adapter.executeRequest).toHaveBeenCalledWith(
					expect.objectContaining({ method }),
				);
			}
		});
	});

	describe('request interceptor', () => {
		it('should call request interceptor before executing request', async () => {
			const requestInterceptor = vi.fn(async (req: RequestConfig) => ({
				...req,
				headers: { ...req.headers, 'X-Intercepted': 'true' },
			}));

			const adapterWithInterceptor = new TestAdapter(baseUrl, {
				intercept: { request: requestInterceptor },
			});

			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapterWithInterceptor.executeRequest).mockResolvedValue(
				mockResponse,
			);

			await adapterWithInterceptor.request('get', '/users', undefined, {}, {});

			expect(requestInterceptor).toHaveBeenCalledWith({
				method: 'get',
				url: 'https://api.example.com/users',
				payload: undefined,
				search: {},
				headers: {},
			});

			expect(adapterWithInterceptor.executeRequest).toHaveBeenCalledWith({
				method: 'get',
				url: 'https://api.example.com/users',
				payload: undefined,
				search: {},
				headers: { 'X-Intercepted': 'true' },
			});
		});

		it('should allow request interceptor to modify all config properties', async () => {
			const requestInterceptor = vi.fn(async (req: RequestConfig) => ({
				...req,
				url: 'https://different.api.com/modified',
				headers: { ...req.headers, Modified: 'yes' },
				search: { ...req.search, intercepted: 'true' },
			}));

			const adapterWithInterceptor = new TestAdapter(baseUrl, {
				intercept: { request: requestInterceptor },
			});

			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapterWithInterceptor.executeRequest).mockResolvedValue(
				mockResponse,
			);

			await adapterWithInterceptor.request('get', '/users', undefined, {}, {});

			expect(adapterWithInterceptor.executeRequest).toHaveBeenCalledWith({
				method: 'get',
				url: 'https://different.api.com/modified',
				payload: undefined,
				search: { intercepted: 'true' },
				headers: { Modified: 'yes' },
			});
		});
	});

	describe('response interceptor', () => {
		it('should call response interceptor after executing request', async () => {
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: { id: '1', name: 'Original' },
				headers: {},
			};

			const responseInterceptor = vi.fn(async (res: ResponseConfig) => ({
				...res,
				data: { ...(res.data as object), intercepted: true },
			}));

			const adapterWithInterceptor = new TestAdapter(baseUrl, {
				intercept: { response: responseInterceptor },
			});

			vi.mocked(adapterWithInterceptor.executeRequest).mockResolvedValue(
				mockResponse,
			);

			const result = await adapterWithInterceptor.request(
				'get',
				'/users',
				undefined,
				{},
				{},
			);

			expect(responseInterceptor).toHaveBeenCalledWith(mockResponse);
			expect(result).toEqual({ id: '1', name: 'Original', intercepted: true });
		});

		it('should allow response interceptor to transform response data', async () => {
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: { users: [{ id: '1' }, { id: '2' }] },
				headers: {},
			};

			const responseInterceptor = vi.fn(async (res: ResponseConfig) => ({
				...res,
				data: (res.data as { users: unknown }).users, // Extract nested data
			}));

			const adapterWithInterceptor = new TestAdapter(baseUrl, {
				intercept: { response: responseInterceptor },
			});

			vi.mocked(adapterWithInterceptor.executeRequest).mockResolvedValue(
				mockResponse,
			);

			const result = await adapterWithInterceptor.request(
				'get',
				'/users',
				undefined,
				{},
				{},
			);

			expect(result).toEqual([{ id: '1' }, { id: '2' }]);
		});
	});

	describe('error handling', () => {
		it('should call getApiError when executeRequest throws', async () => {
			const error = new Error('Network error');
			const apiError = new ApiError(0, {}, {} as RequestConfig);

			vi.mocked(adapter.executeRequest).mockRejectedValue(error);
			vi.mocked(adapter.getApiError).mockReturnValue(apiError);

			await expect(
				adapter.request('get', '/users', undefined, {}, {}),
			).rejects.toThrow(apiError);

			expect(adapter.getApiError).toHaveBeenCalledWith(error, {
				method: 'get',
				url: 'https://api.example.com/users',
				payload: undefined,
				search: {},
				headers: {},
			});
		});

		it('should call error interceptor when error occurs', async () => {
			const error = new Error('Network error');
			const originalApiError = new ApiError(0, {}, {} as RequestConfig);
			const modifiedApiError = new ApiError(0, {}, {} as RequestConfig);

			const errorInterceptor = vi.fn(async () => modifiedApiError);

			const adapterWithInterceptor = new TestAdapter(baseUrl, {
				intercept: { error: errorInterceptor },
			});

			vi.mocked(adapterWithInterceptor.executeRequest).mockRejectedValue(error);
			vi.mocked(adapterWithInterceptor.getApiError).mockReturnValue(
				originalApiError,
			);

			await expect(
				adapterWithInterceptor.request('get', '/users', undefined, {}, {}),
			).rejects.toThrow(modifiedApiError);

			expect(errorInterceptor).toHaveBeenCalledWith(originalApiError);
		});

		it('should pass request config to getApiError', async () => {
			const error = new Error('Server error');
			const headers = { Authorization: 'Bearer token' };
			const search = { page: 1 };
			const payload = { data: 'test' };

			vi.mocked(adapter.executeRequest).mockRejectedValue(error);
			vi.mocked(adapter.getApiError).mockReturnValue(
				new ApiError(500, {}, {} as RequestConfig),
			);

			try {
				await adapter.request('post', '/users', payload, search, headers);
			} catch {
				// Expected to throw
			}

			expect(adapter.getApiError).toHaveBeenCalledWith(error, {
				method: 'post',
				url: 'https://api.example.com/users',
				payload,
				search,
				headers,
			});
		});
	});

	describe('interceptor chain', () => {
		it('should apply all interceptors in correct order: request -> execute -> response', async () => {
			const callOrder: string[] = [];

			const requestInterceptor = vi.fn(async (req: RequestConfig) => {
				callOrder.push('request-interceptor');
				return req;
			});

			const responseInterceptor = vi.fn(async (res: ResponseConfig) => {
				callOrder.push('response-interceptor');
				return res;
			});

			const adapterWithInterceptors = new TestAdapter(baseUrl, {
				intercept: {
					request: requestInterceptor,
					response: responseInterceptor,
				},
			});

			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapterWithInterceptors.executeRequest).mockImplementation(
				async () => {
					callOrder.push('execute-request');
					return mockResponse;
				},
			);

			await adapterWithInterceptors.request('get', '/users', undefined, {}, {});

			expect(callOrder).toEqual([
				'request-interceptor',
				'execute-request',
				'response-interceptor',
			]);
		});

		it('should handle request interceptor followed by error', async () => {
			const callOrder: string[] = [];

			const requestInterceptor = vi.fn(async (req: RequestConfig) => {
				callOrder.push('request-interceptor');
				return req;
			});

			const errorInterceptor = vi.fn(async (err: ApiError) => {
				callOrder.push('error-interceptor');
				return err;
			});

			const adapterWithInterceptors = new TestAdapter(baseUrl, {
				intercept: {
					request: requestInterceptor,
					error: errorInterceptor,
				},
			});

			const error = new Error('Error');
			vi.mocked(adapterWithInterceptors.executeRequest).mockRejectedValue(
				error,
			);
			vi.mocked(adapterWithInterceptors.getApiError).mockReturnValue(
				new ApiError(500, {}, {} as RequestConfig),
			);

			try {
				await adapterWithInterceptors.request(
					'get',
					'/users',
					undefined,
					{},
					{},
				);
			} catch {
				// Expected
			}

			expect(callOrder).toEqual(['request-interceptor', 'error-interceptor']);
		});
	});

	describe('return value', () => {
		it('should return response.data from successful request', async () => {
			const data = { id: '1', name: 'Test', nested: { value: 42 } };
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data,
				headers: { 'Content-Type': 'application/json' },
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			const result = await adapter.request('get', '/users', undefined, {}, {});

			expect(result).toBe(data);
			expect(result).not.toBe(mockResponse);
		});

		it('should return transformed data after response interceptor', async () => {
			const originalData = { wrapper: { actual: 'data' } };
			const transformedData = { actual: 'data' };

			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: originalData,
				headers: {},
			};

			const responseInterceptor = vi.fn(async (res: ResponseConfig) => ({
				...res,
				data: transformedData,
			}));

			const adapterWithInterceptor = new TestAdapter(baseUrl, {
				intercept: { response: responseInterceptor },
			});

			vi.mocked(adapterWithInterceptor.executeRequest).mockResolvedValue(
				mockResponse,
			);

			const result = await adapterWithInterceptor.request(
				'get',
				'/users',
				undefined,
				{},
				{},
			);

			expect(result).toBe(transformedData);
		});
	});

	describe('URL construction', () => {
		it('should handle baseUrl with trailing slash', async () => {
			const adapterWithSlash = new TestAdapter('https://api.example.com/', {});
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapterWithSlash.executeRequest).mockResolvedValue(
				mockResponse,
			);

			await adapterWithSlash.request('get', '/users', undefined, {}, {});

			expect(adapterWithSlash.executeRequest).toHaveBeenCalledWith(
				expect.objectContaining({
					url: 'https://api.example.com/users',
				}),
			);
		});

		it('should handle path without leading slash', async () => {
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			await adapter.request('get', 'users', undefined, {}, {});

			expect(adapter.executeRequest).toHaveBeenCalledWith(
				expect.objectContaining({
					url: 'https://api.example.com/users',
				}),
			);
		});

		it('should handle complex paths', async () => {
			const mockResponse: ResponseConfig = {
				request: {} as RequestConfig,
				status: 200,
				data: {},
				headers: {},
			};

			vi.mocked(adapter.executeRequest).mockResolvedValue(mockResponse);

			await adapter.request(
				'get',
				'/api/v2/users/123/posts/456',
				undefined,
				{},
				{},
			);

			expect(adapter.executeRequest).toHaveBeenCalledWith(
				expect.objectContaining({
					url: 'https://api.example.com/api/v2/users/123/posts/456',
				}),
			);
		});
	});
});
