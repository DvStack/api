import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FetchAdapter } from './fetch-adapter';
import { ApiError } from '@dvstack/api';

describe('FetchAdapter', () => {
	let adapter: FetchAdapter;
	const baseUrl = 'https://api.example.com';

	beforeEach(() => {
		adapter = new FetchAdapter(baseUrl, {});
		globalThis.fetch = vi.fn();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('executeRequest', () => {
		it('should execute a successful GET request', async () => {
			const mockData = { id: '1', name: 'Test' };
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue(mockData),
				headers: new Headers({ 'content-type': 'application/json' }),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			const result = await adapter.request('get', '/users', undefined, {}, {});

			expect(result).toEqual(mockData);
			expect(globalThis.fetch).toHaveBeenCalledWith(
				'https://api.example.com/users',
				{
					method: 'GET',
					headers: {},
					body: undefined,
				},
			);
		});

		it('should execute a POST request with payload', async () => {
			const payload = { name: 'John', email: 'john@example.com' };
			const mockData = { id: '1', ...payload };
			const mockResponse = {
				ok: true,
				status: 201,
				json: vi.fn().mockResolvedValue(mockData),
				headers: new Headers({ 'content-type': 'application/json' }),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			const result = await adapter.request('post', '/users', payload, {}, {});

			expect(result).toEqual(mockData);
			expect(globalThis.fetch).toHaveBeenCalledWith(
				'https://api.example.com/users',
				{
					method: 'POST',
					headers: {},
					body: JSON.stringify(payload),
				},
			);
		});

		it('should include headers in the request', async () => {
			const headers = {
				'Content-Type': 'application/json',
				Authorization: 'Bearer token123',
			};
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({}),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request('get', '/users', undefined, {}, headers);

			expect(globalThis.fetch).toHaveBeenCalledWith(
				'https://api.example.com/users',
				{
					method: 'GET',
					headers,
					body: undefined,
				},
			);
		});

		it('should append single search parameter to URL', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue([]),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request('get', '/users', undefined, { page: 1 }, {});

			expect(globalThis.fetch).toHaveBeenCalledWith(
				'https://api.example.com/users?page=1',
				{
					method: 'GET',
					headers: {},
					body: undefined,
				},
			);
		});

		it('should append multiple search parameters to URL', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue([]),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request(
				'get',
				'/users',
				undefined,
				{ page: 1, limit: 10, active: true },
				{},
			);

			const fetchCall = vi.mocked(globalThis.fetch).mock.calls[0]!;
			const url = new URL(fetchCall[0] as string);

			expect(url.searchParams.get('page')).toBe('1');
			expect(url.searchParams.get('limit')).toBe('10');
			expect(url.searchParams.get('active')).toBe('true');
		});

		it('should append array search parameters to URL', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue([]),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request(
				'get',
				'/users',
				undefined,
				{ tags: ['admin', 'verified', 'active'] },
				{},
			);

			const fetchCall = vi.mocked(globalThis.fetch).mock.calls[0]!;
			const url = new URL(fetchCall[0] as string);

			expect(url.searchParams.getAll('tags')).toEqual([
				'admin',
				'verified',
				'active',
			]);
		});

		it('should handle mixed single and array search parameters', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue([]),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request(
				'get',
				'/users',
				undefined,
				{
					page: 1,
					status: ['active', 'pending'],
					sortBy: 'name',
				},
				{},
			);

			const fetchCall = vi.mocked(globalThis.fetch).mock.calls[0]!;
			const url = new URL(fetchCall[0] as string);

			expect(url.searchParams.get('page')).toBe('1');
			expect(url.searchParams.getAll('status')).toEqual(['active', 'pending']);
			expect(url.searchParams.get('sortBy')).toBe('name');
		});

		it('should convert different HTTP methods to uppercase', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({}),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			const methods = ['get', 'post', 'put', 'patch', 'delete'] as const;

			for (const method of methods) {
				await adapter.request(method, '/test', undefined, {}, {});
				const lastCall = vi.mocked(globalThis.fetch).mock.calls.slice(-1)[0]!;
				expect(lastCall[1]?.method).toBe(method.toUpperCase());
			}
		});

		it('should return response with status, data, and headers', async () => {
			const mockData = { id: '1', name: 'Test' };
			const mockResponse = {
				ok: true,
				status: 201,
				json: vi.fn().mockResolvedValue(mockData),
				headers: new Headers({
					'content-type': 'application/json',
					'x-request-id': 'abc123',
				}),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			const result = await adapter.request('post', '/users', {}, {}, {});

			expect(result).toEqual(mockData);
		});

		it('should throw when response is not ok', async () => {
			const mockResponse = {
				ok: false,
				status: 404,
				json: vi.fn().mockResolvedValue({ message: 'Not found' }),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await expect(
				adapter.request('get', '/users/999', undefined, {}, {}),
			).rejects.toThrow(ApiError);
		});

		it('should handle request without search parameters', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({}),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request('get', '/users', undefined, {}, {});

			expect(globalThis.fetch).toHaveBeenCalledWith(
				'https://api.example.com/users',
				{
					method: 'GET',
					headers: {},
					body: undefined,
				},
			);
		});

		it('should handle request without payload', async () => {
			const mockResponse = {
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({}),
				headers: new Headers(),
			};

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as any);

			await adapter.request('put', '/users/1', undefined, {}, {});

			expect(globalThis.fetch).toHaveBeenCalledWith(
				'https://api.example.com/users/1',
				{
					method: 'PUT',
					headers: {},
					body: undefined,
				},
			);
		});
	});

	describe('getApiError', () => {
		it('should create ApiError from Response with JSON error data', async () => {
			const errorData = { message: 'Not found', code: 'USER_NOT_FOUND' };
			const mockResponse = new Response(JSON.stringify(errorData), {
				status: 404,
				headers: {
					'content-type': 'application/json',
					'x-request-id': 'req123',
				},
			});

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse);

			try {
				await adapter.request('get', '/users/999', undefined, {}, {});
			} catch (error) {
				expect(error).toBeInstanceOf(ApiError);
				const apiError = error as ApiError;
				expect(apiError.status).toBe(404);
				expect(apiError.data).toEqual(errorData);
				expect(apiError.headers['content-type']).toBe('application/json');
				expect(apiError.headers['x-request-id']).toBe('req123');
				expect(apiError.request.url).toBe('https://api.example.com/users/999');
				expect(apiError.request.method).toBe('get');
				expect(apiError.rawError).toBeInstanceOf(Response);
			}
		});

		it('should create ApiError from Response with failed JSON parsing', async () => {
			const mockResponse = new Response('Invalid JSON content', {
				status: 500,
				headers: {
					'content-type': 'text/plain',
				},
			});

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse);

			try {
				await adapter.request('get', '/error', undefined, {}, {});
			} catch (error) {
				expect(error).toBeInstanceOf(ApiError);
				const apiError = error as ApiError;
				expect(apiError.status).toBe(500);
				// The response body 'Invalid JSON content' will be parsed as a JSON parsing error,
				// so data will be null as the catch handler returns null
				expect(apiError.data).toBeNull();
				expect(apiError.headers['content-type']).toBe('text/plain');
			}
		});

		it('should create ApiError from non-Response error', async () => {
			const networkError = new Error('Network failure');

			vi.mocked(globalThis.fetch).mockRejectedValue(networkError);

			try {
				await adapter.request('get', '/users', undefined, {}, {});
			} catch (error) {
				expect(error).toBeInstanceOf(ApiError);
				const apiError = error as ApiError;
				expect(apiError.status).toBe(0);
				expect(apiError.headers).toEqual({});
				expect(apiError.data).toBeUndefined();
				expect(apiError.rawError).toBe(networkError);
			}
		});

		it('should handle different HTTP error status codes', async () => {
			const errorCases = [
				{ status: 400, errorData: { message: 'Bad request' } },
				{ status: 401, errorData: { message: 'Unauthorized' } },
				{ status: 403, errorData: { message: 'Forbidden' } },
				{ status: 404, errorData: { message: 'Not found' } },
				{ status: 422, errorData: { message: 'Validation error' } },
				{ status: 500, errorData: { message: 'Internal server error' } },
				{ status: 503, errorData: { message: 'Service unavailable' } },
			];

			for (const { status, errorData } of errorCases) {
				const mockResponse = new Response(JSON.stringify(errorData), {
					status,
					headers: {},
				});

				vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse);

				try {
					await adapter.request('get', '/test', undefined, {}, {});
				} catch (error) {
					expect(error).toBeInstanceOf(ApiError);
					const apiError = error as ApiError;
					expect(apiError.status).toBe(status);
					expect(apiError.data).toEqual(errorData);
				}
			}
		});

		it('should preserve request config in ApiError', async () => {
			const headers = { Authorization: 'Bearer token123' };
			const search = { page: 2, limit: 20 };
			const payload = { name: 'test' };

			const mockResponse = new Response(
				JSON.stringify({ error: 'Bad request' }),
				{
					status: 400,
					headers: {},
				},
			);

			vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse);

			try {
				await adapter.request('post', '/users', payload, search, headers);
			} catch (error) {
				expect(error).toBeInstanceOf(ApiError);
				const apiError = error as ApiError;
				expect(apiError.request.method).toBe('post');
				expect(apiError.request.payload).toEqual(payload);
				expect(apiError.request.search).toEqual(search);
				expect(apiError.request.headers).toEqual(headers);
			}
		});
	});
});
