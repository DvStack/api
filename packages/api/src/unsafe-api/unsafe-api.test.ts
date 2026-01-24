import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UnsafeApi } from './unsafe-api';
import { HttpAdapter } from '../adapter';
import { Endpoint } from './types';

type TestApiDefinition = {
	'/products': {
		get: Endpoint<{
			response: { id: string; name: string }[];
			search: {
				category?: string;
				minPrice?: number;
				maxPrice?: number;
				tags?: string[];
				inStock?: boolean;
			};
			headers: {
				'x-api-key': string;
			};
		}>;
	};
	'/users': {
		get: Endpoint<{
			response: {
				data: {
					id: string;
					name: string;
					email: string;
					role: 'admin' | 'user' | 'guest';
				}[];
				pagination: {
					page: number;
					pageSize: number;
					total: number;
					hasNext: boolean;
				};
			};
			search: {
				page?: number;
				pageSize?: number;
				role?: 'admin' | 'user' | 'guest';
				search?: string;
			};
		}>;
		post: Endpoint<{
			payload: {
				name: string;
				email: string;
				role?: 'admin' | 'user' | 'guest';
				metadata?: Record<string, unknown>;
			};
			response: { id: string; name: string; email: string };
			headers: {
				'content-type': 'application/json';
			};
		}>;
	};
	'/users/:userId': {
		get: Endpoint<{
			response: {
				id: string;
				name: string;
				email: string;
				profile: {
					avatar?: string;
					bio?: string;
					settings: {
						notifications: boolean;
						theme: 'light' | 'dark' | 'auto';
					};
				};
				createdAt: string;
				updatedAt: string;
			};
		}>;
		put: Endpoint<{
			payload: {
				name?: string;
				email?: string;
				profile?: {
					avatar?: string;
					bio?: string;
					settings?: {
						notifications?: boolean;
						theme?: 'light' | 'dark' | 'auto';
					};
				};
			};
			response: { id: string; name: string };
		}>;
		delete: Endpoint<{
			response: { success: boolean };
		}>;
	};
	'/posts/:postId/comments/:commentId': {
		get: Endpoint<{
			response: {
				id: string;
				text: string;
				author: {
					id: string;
					name: string;
					avatar?: string;
				};
				reactions: Array<{
					type: 'like' | 'love' | 'laugh' | 'sad' | 'angry';
					count: number;
					userReacted: boolean;
				}>;
				replies?: Array<{
					id: string;
					text: string;
					authorId: string;
					createdAt: string;
				}>;
			};
		}>;
		patch: Endpoint<{
			payload: { text: string };
			response: { id: string; text: string };
		}>;
	};
	'/items': {
		post: Endpoint<{
			payload: { name: string };
			response: { id: string };
		}>;
	};
	'/analytics/reports': {
		get: Endpoint<{
			response: {
				summary: {
					totalViews: number;
					uniqueVisitors: number;
					averageSessionDuration: number;
					bounceRate: number;
				};
				timeSeriesData: Array<{
					timestamp: string;
					views: number;
					visitors: number;
				}>;
				topPages: Array<{
					path: string;
					views: number;
					avgTimeOnPage: number;
				}>;
			};
			search: {
				startDate: string;
				endDate: string;
				granularity?: 'hour' | 'day' | 'week' | 'month';
				metrics?: Array<'views' | 'visitors' | 'duration' | 'bounce'>;
			};
			headers: {
				authorization: string;
				'x-analytics-version': string;
			};
		}>;
	};
	'/files/:fileId/upload': {
		post: Endpoint<{
			payload: {
				file: File | Blob;
				metadata: {
					filename: string;
					mimeType: string;
					size: number;
					tags?: string[];
					description?: string;
				};
				options?: {
					overwrite?: boolean;
					compress?: boolean;
					visibility?: 'public' | 'private' | 'internal';
				};
			};
			response: {
				id: string;
				url: string;
				cdnUrl?: string;
				thumbnailUrl?: string;
				metadata: {
					filename: string;
					mimeType: string;
					size: number;
					checksum: string;
				};
				uploadedAt: string;
			};
			headers: {
				'content-type': string;
			};
		}>;
	};
	'/search': {
		get: Endpoint<{
			response: {
				results: Array<
					| { type: 'user'; id: string; name: string; email: string }
					| { type: 'post'; id: string; title: string; content: string }
					| { type: 'product'; id: string; name: string; price: number }
				>;
				facets: {
					types: Record<string, number>;
					categories: Record<string, number>;
				};
				totalResults: number;
			};
			search: {
				q: string;
				type?: 'user' | 'post' | 'product' | 'all';
				filters?: string[];
				page?: number;
				limit?: number;
			};
		}>;
	};
};

describe('UnsafeApi', () => {
	let mockAdapter: HttpAdapter;
	let api: UnsafeApi<TestApiDefinition>;

	beforeEach(() => {
		class MockAdapter extends HttpAdapter {
			request = vi.fn();
			executeRequest = vi.fn();
			getApiError = vi.fn();
		}
		mockAdapter = new MockAdapter('https://api.example.com', {});
		api = new UnsafeApi<TestApiDefinition>(mockAdapter);
	});

	describe('GET requests', () => {
		it('should call adapter for simple GET request with minimal required options', async () => {
			const mockResponse = [
				{ id: '1', name: 'Product 1' },
				{ id: '2', name: 'Product 2' },
			];
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/products', {
				headers: { 'x-api-key': 'test-key' },
				search: {},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/products',
				undefined,
				{},
				{ 'x-api-key': 'test-key' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with required headers', async () => {
			const mockResponse = [{ id: '1', name: 'Product 1' }];
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/products', {
				headers: { 'x-api-key': 'test-key' },
				search: {},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/products',
				undefined,
				{},
				{ 'x-api-key': 'test-key' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with search parameters', async () => {
			const mockResponse = [{ id: '1', name: 'Product 1' }];
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/products', {
				headers: { 'x-api-key': 'test-key' },
				search: {
					category: 'electronics',
					minPrice: 100,
					maxPrice: 500,
					tags: ['featured', 'new'],
					inStock: true,
				},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/products',
				undefined,
				{
					category: 'electronics',
					minPrice: 100,
					maxPrice: 500,
					tags: ['featured', 'new'],
					inStock: true,
				},
				{ 'x-api-key': 'test-key' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with optional search parameters', async () => {
			const mockResponse = {
				data: [
					{
						id: '1',
						name: 'John',
						email: 'john@example.com',
						role: 'admin' as const,
					},
				],
				pagination: { page: 1, pageSize: 10, total: 1, hasNext: false },
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/users', {
				search: {
					page: 1,
					pageSize: 10,
					role: 'admin',
					search: 'john',
				},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users',
				undefined,
				{ page: 1, pageSize: 10, role: 'admin', search: 'john' },
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with path parameters', async () => {
			const mockResponse = {
				id: '123',
				name: 'John Doe',
				email: 'john@example.com',
				profile: {
					avatar: 'avatar.jpg',
					bio: 'Developer',
					settings: { notifications: true, theme: 'dark' as const },
				},
				createdAt: '2024-01-01',
				updatedAt: '2024-01-02',
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/users/:userId', {
				params: { userId: '123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users/123',
				undefined,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with multiple path parameters', async () => {
			const mockResponse = {
				id: 'comment-1',
				text: 'Great post!',
				author: { id: '1', name: 'John', avatar: 'avatar.jpg' },
				reactions: [{ type: 'like' as const, count: 5, userReacted: true }],
				replies: [
					{
						id: 'reply-1',
						text: 'Thanks!',
						authorId: '2',
						createdAt: '2024-01-01',
					},
				],
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/posts/:postId/comments/:commentId', {
				params: { postId: 'post-123', commentId: 'comment-1' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/posts/post-123/comments/comment-1',
				undefined,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with headers and search parameters', async () => {
			const mockResponse = {
				summary: {
					totalViews: 1000,
					uniqueVisitors: 500,
					averageSessionDuration: 120,
					bounceRate: 0.3,
				},
				timeSeriesData: [{ timestamp: '2024-01-01', views: 100, visitors: 50 }],
				topPages: [{ path: '/home', views: 200, avgTimeOnPage: 60 }],
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/analytics/reports', {
				headers: {
					authorization: 'Bearer token',
					'x-analytics-version': 'v2',
				},
				search: {
					startDate: '2024-01-01',
					endDate: '2024-01-31',
					granularity: 'day',
					metrics: ['views', 'visitors'],
				},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/analytics/reports',
				undefined,
				{
					startDate: '2024-01-01',
					endDate: '2024-01-31',
					granularity: 'day',
					metrics: ['views', 'visitors'],
				},
				{
					authorization: 'Bearer token',
					'x-analytics-version': 'v2',
				},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle GET request with complex search response', async () => {
			const mockResponse = {
				results: [
					{
						type: 'user' as const,
						id: '1',
						name: 'John',
						email: 'john@example.com',
					},
					{
						type: 'product' as const,
						id: '2',
						name: 'Widget',
						price: 99.99,
					},
				],
				facets: {
					types: { user: 10, product: 5 },
					categories: { electronics: 3, books: 2 },
				},
				totalResults: 15,
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.get('/search', {
				search: {
					q: 'test query',
					type: 'all',
					filters: ['category:electronics'],
					page: 1,
					limit: 20,
				},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/search',
				undefined,
				{
					q: 'test query',
					type: 'all',
					filters: ['category:electronics'],
					page: 1,
					limit: 20,
				},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should encode path parameters correctly', async () => {
			const mockResponse = {
				id: 'user@123',
				name: 'Test User',
				email: 'test@example.com',
				profile: {
					settings: { notifications: true, theme: 'light' as const },
				},
				createdAt: '2024-01-01',
				updatedAt: '2024-01-02',
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			await api.get('/users/:userId', {
				params: { userId: 'user@123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users/user%40123',
				undefined,
				{},
				{},
			);
		});
	});

	describe('POST requests', () => {
		it('should handle POST request with payload and required headers', async () => {
			const mockResponse = { id: '1', name: 'Jane', email: 'jane@example.com' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = {
				name: 'Jane',
				email: 'jane@example.com',
			};

			const result = await api.post('/users', payload, {
				headers: { 'content-type': 'application/json' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'post',
				'/users',
				payload,
				{},
				{ 'content-type': 'application/json' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle POST request with optional role field', async () => {
			const mockResponse = { id: '1', name: 'Jane', email: 'jane@example.com' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = {
				name: 'Jane',
				email: 'jane@example.com',
				role: 'admin' as const,
			};

			const result = await api.post('/users', payload, {
				headers: { 'content-type': 'application/json' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'post',
				'/users',
				payload,
				{},
				{ 'content-type': 'application/json' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle POST request with optional payload fields', async () => {
			const mockResponse = { id: '1', name: 'Jane', email: 'jane@example.com' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = {
				name: 'Jane',
				email: 'jane@example.com',
				role: 'guest' as const,
				metadata: { source: 'signup', campaign: 'winter2024' },
			};

			const result = await api.post('/users', payload, {
				headers: { 'content-type': 'application/json' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'post',
				'/users',
				payload,
				{},
				{ 'content-type': 'application/json' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle POST request with simple payload', async () => {
			const mockResponse = { id: 'item-123' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = { name: 'New Item' };

			const result = await api.post('/items', payload);

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'post',
				'/items',
				payload,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle POST request with complex nested payload', async () => {
			const mockResponse = {
				id: 'file-123',
				url: 'https://cdn.example.com/file-123',
				cdnUrl: 'https://cdn.example.com/file-123',
				thumbnailUrl: 'https://cdn.example.com/file-123-thumb',
				metadata: {
					filename: 'document.pdf',
					mimeType: 'application/pdf',
					size: 1024000,
					checksum: 'abc123',
				},
				uploadedAt: '2024-01-01T00:00:00Z',
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const mockFile = new Blob(['file content'], { type: 'application/pdf' });
			const payload = {
				file: mockFile,
				metadata: {
					filename: 'document.pdf',
					mimeType: 'application/pdf',
					size: 1024000,
					tags: ['important', 'contract'],
					description: 'Contract document',
				},
				options: {
					overwrite: true,
					compress: false,
					visibility: 'private' as const,
				},
			};

			const result = await api.post('/files/:fileId/upload', payload, {
				params: { fileId: 'file-123' },
				headers: { 'content-type': 'multipart/form-data' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'post',
				'/files/file-123/upload',
				payload,
				{},
				{ 'content-type': 'multipart/form-data' },
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle POST request with path parameters', async () => {
			const mockResponse = {
				id: 'file-456',
				url: 'https://cdn.example.com/file-456',
				metadata: {
					filename: 'image.jpg',
					mimeType: 'image/jpeg',
					size: 512000,
					checksum: 'def456',
				},
				uploadedAt: '2024-01-01T00:00:00Z',
			};
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const mockFile = new Blob(['image data'], { type: 'image/jpeg' });
			const payload = {
				file: mockFile,
				metadata: {
					filename: 'image.jpg',
					mimeType: 'image/jpeg',
					size: 512000,
				},
			};

			const result = await api.post('/files/:fileId/upload', payload, {
				params: { fileId: 'file-456' },
				headers: { 'content-type': 'multipart/form-data' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'post',
				'/files/file-456/upload',
				payload,
				{},
				{ 'content-type': 'multipart/form-data' },
			);
			expect(result).toEqual(mockResponse);
		});
	});

	describe('PUT requests', () => {
		it('should handle PUT request with payload and path parameters', async () => {
			const mockResponse = { id: '123', name: 'Updated Name' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = { name: 'Updated Name' };

			const result = await api.put('/users/:userId', payload, {
				params: { userId: '123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'put',
				'/users/123',
				payload,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle PUT request with nested optional fields', async () => {
			const mockResponse = { id: '123', name: 'John Doe' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = {
				name: 'John Doe',
				email: 'john.doe@example.com',
				profile: {
					avatar: 'new-avatar.jpg',
					bio: 'Updated bio',
					settings: {
						notifications: false,
						theme: 'auto' as const,
					},
				},
			};

			const result = await api.put('/users/:userId', payload, {
				params: { userId: '123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'put',
				'/users/123',
				payload,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle PUT request with partial update', async () => {
			const mockResponse = { id: '123', name: 'John Doe' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = {
				profile: {
					settings: {
						theme: 'dark' as const,
					},
				},
			};

			const result = await api.put('/users/:userId', payload, {
				params: { userId: '123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'put',
				'/users/123',
				payload,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});
	});

	describe('PATCH requests', () => {
		it('should handle PATCH request with payload and path parameters', async () => {
			const mockResponse = { id: 'comment-1', text: 'Updated comment' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = { text: 'Updated comment' };

			const result = await api.patch(
				'/posts/:postId/comments/:commentId',
				payload,
				{
					params: { postId: 'post-123', commentId: 'comment-1' },
				},
			);

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'patch',
				'/posts/post-123/comments/comment-1',
				payload,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle PATCH request with multiple path parameters', async () => {
			const mockResponse = { id: 'comment-2', text: 'Another update' };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const payload = { text: 'Another update' };

			const result = await api.patch(
				'/posts/:postId/comments/:commentId',
				payload,
				{
					params: { postId: 'post-456', commentId: 'comment-2' },
				},
			);

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'patch',
				'/posts/post-456/comments/comment-2',
				payload,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});
	});

	describe('DELETE requests', () => {
		it('should handle DELETE request with path parameters', async () => {
			const mockResponse = { success: true };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.delete('/users/:userId', {
				params: { userId: '123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'delete',
				'/users/123',
				undefined,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});

		it('should handle DELETE request without options', async () => {
			const mockResponse = { success: true };
			vi.mocked(mockAdapter.request).mockResolvedValue(mockResponse);

			const result = await api.delete('/users/:userId', {
				params: { userId: '456' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'delete',
				'/users/456',
				undefined,
				{},
				{},
			);
			expect(result).toEqual(mockResponse);
		});
	});

	describe('Path building', () => {
		it('should correctly replace single path parameter', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				id: '1',
				name: 'Test',
			});

			await api.get('/users/:userId', {
				params: { userId: 'abc-123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users/abc-123',
				undefined,
				{},
				{},
			);
		});

		it('should correctly replace multiple path parameters', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				id: 'comment-1',
				text: 'test',
			});

			await api.get('/posts/:postId/comments/:commentId', {
				params: { postId: 'post-789', commentId: 'comment-456' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/posts/post-789/comments/comment-456',
				undefined,
				{},
				{},
			);
		});

		it('should encode special characters in path parameters', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				id: '1',
				name: 'Test',
				email: 'test@example.com',
				profile: {
					settings: { notifications: true, theme: 'light' as const },
				},
				createdAt: '2024-01-01',
				updatedAt: '2024-01-02',
			});

			await api.get('/users/:userId', {
				params: { userId: 'user/with/slashes' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users/user%2Fwith%2Fslashes',
				undefined,
				{},
				{},
			);
		});

		it('should handle path parameters with spaces', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				id: '1',
				name: 'Test',
				email: 'test@example.com',
				profile: {
					settings: { notifications: true, theme: 'light' as const },
				},
				createdAt: '2024-01-01',
				updatedAt: '2024-01-02',
			});

			await api.get('/users/:userId', {
				params: { userId: 'user with spaces' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users/user%20with%20spaces',
				undefined,
				{},
				{},
			);
		});
	});

	describe('Request configuration extraction', () => {
		it('should extract headers, search, and params correctly', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue([]);

			await api.get('/products', {
				headers: { 'x-api-key': 'key123' },
				search: { category: 'electronics' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/products',
				undefined,
				{ category: 'electronics' },
				{ 'x-api-key': 'key123' },
			);
		});

		it('should handle empty search parameters', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue([]);

			await api.get('/products', {
				headers: { 'x-api-key': 'test-key' },
				search: {},
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/products',
				undefined,
				{},
				{ 'x-api-key': 'test-key' },
			);
		});

		it('should default to empty objects when options properties are missing', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue([]);

			await api.get('/users/:userId', {
				params: { userId: '123' },
			});

			expect(mockAdapter.request).toHaveBeenCalledWith(
				'get',
				'/users/123',
				undefined,
				{},
				{},
			);
		});
	});

	describe('Type safety tests', () => {
		it('should enforce required headers at compile time', async () => {
			// This test validates that TypeScript compilation enforces type requirements
			vi.mocked(mockAdapter.request).mockResolvedValue([]);

			// Required headers must be present
			await api.get('/products', {
				headers: { 'x-api-key': 'test-key' },
				search: {},
			});

			// Required headers for analytics
			await api.get('/analytics/reports', {
				headers: {
					authorization: 'Bearer token',
					'x-analytics-version': 'v2',
				},
				search: {
					startDate: '2024-01-01',
					endDate: '2024-01-31',
				},
			});

			expect(mockAdapter.request).toHaveBeenCalledTimes(2);
		});

		it('should enforce required search parameters at compile time', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				results: [],
				facets: { types: {}, categories: {} },
				totalResults: 0,
			});

			// Required search parameter 'q' must be present
			await api.get('/search', {
				search: { q: 'test query' },
			});

			expect(mockAdapter.request).toHaveBeenCalled();
		});

		it('should enforce payload types at compile time', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				id: '1',
				name: 'Test',
				email: 'test@example.com',
			});

			// All required payload fields must be present
			await api.post(
				'/users',
				{
					name: 'Test User',
					email: 'test@example.com',
				},
				{
					headers: { 'content-type': 'application/json' },
				},
			);

			expect(mockAdapter.request).toHaveBeenCalled();
		});

		it('should allow optional fields in payload', async () => {
			vi.mocked(mockAdapter.request).mockResolvedValue({
				id: '1',
				name: 'Test',
				email: 'test@example.com',
			});

			// Optional fields can be omitted
			await api.post(
				'/users',
				{
					name: 'Test User',
					email: 'test@example.com',
				},
				{
					headers: { 'content-type': 'application/json' },
				},
			);

			// Or included
			await api.post(
				'/users',
				{
					name: 'Test User',
					email: 'test@example.com',
					role: 'admin',
					metadata: { source: 'api' },
				},
				{
					headers: { 'content-type': 'application/json' },
				},
			);

			expect(mockAdapter.request).toHaveBeenCalledTimes(2);
		});
	});
});
