import { AxiosAdapter } from './axios-adapter';
import axios from 'axios';
import { ApiError } from '@dvstack/api';
import type { RequestConfig } from '@dvstack/api';
import { describe, it, beforeEach, afterEach, expect, vi } from 'vitest';

vi.mock('axios');

const mockedAxios = axios as unknown as {
	create: typeof axios.create;
	request: ReturnType<typeof vi.fn>;
};

describe('AxiosAdapter', () => {
	const baseUrl = 'https://api.example.com';
	const options = {};
	let adapter: AxiosAdapter;

	beforeEach(() => {
		// Mock axios.create BEFORE instantiating AxiosAdapter
		mockedAxios.create = vi.fn().mockReturnValue(mockedAxios);
		mockedAxios.request = vi.fn();
		(axios.create as any) = mockedAxios.create;
		adapter = new AxiosAdapter(baseUrl, options);
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	it('should execute request and return response', async () => {
		const response = {
			data: { foo: 'bar' },
			status: 200,
			headers: { 'content-type': 'application/json' },
			config: {},
		};
		mockedAxios.request.mockResolvedValue(response);

		const config: RequestConfig = {
			url: 'https://api.example.com/test',
			method: 'get',
			headers: { Accept: 'application/json' },
			payload: undefined,
			search: undefined,
		};
		const result = await adapter['executeRequest'](config);
		expect(result).toEqual({
			data: { foo: 'bar' },
			status: 200,
			headers: { 'content-type': 'application/json' },
			request: config,
		});
		expect(mockedAxios.request).toHaveBeenCalledWith({
			url: 'https://api.example.com/test',
			params: undefined,
			data: undefined,
			method: 'get',
			headers: { Accept: 'application/json' },
		});
	});

	it('should handle error and return ApiError', async () => {
		const config: RequestConfig = {
			url: 'https://api.example.com/test',
			method: 'get',
			headers: {},
			payload: undefined,
			search: undefined,
		};
		const errorResponse = {
			status: 404,
			data: { error: 'Not found' },
			headers: { 'content-type': 'application/json' },
		};
		const axiosError = {
			isAxiosError: true,
			response: errorResponse,
		};
		// Patch axios.isAxiosError to return true for our mock
		vi.spyOn(axios, 'isAxiosError').mockImplementation(
			(err) => err && err.isAxiosError === true,
		);
		// @ts-ignore
		const apiError = await adapter['getApiError'](axiosError, config);
		expect(apiError).toBeInstanceOf(ApiError);
		expect(apiError.status).toBe(404);
		expect(apiError.headers).toEqual({ 'content-type': 'application/json' });
		expect(apiError.data).toEqual({ error: 'Not found' });
		expect(apiError.request).toBe(config);
	});

	it('should handle non-Axios error in getApiError', async () => {
		const config: RequestConfig = {
			url: 'https://api.example.com/test',
			method: 'get',
			headers: {},
			payload: undefined,
			search: undefined,
		};
		const err = new Error('Something went wrong');
		// @ts-ignore
		const apiError = await adapter['getApiError'](err, config);
		expect(apiError).toBeInstanceOf(ApiError);
		expect(apiError.status).toBe(0);
		expect(apiError.headers).toEqual({});
		expect(apiError.data).toBeUndefined();
		expect(apiError.request).toBe(config);
		expect(apiError.rawError).toBe(err);
	});
});
