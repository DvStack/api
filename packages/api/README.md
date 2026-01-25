# @dvstack/api

A type-safe, flexible HTTP API client for TypeScript with support for path parameters, query strings, headers, and interceptors.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)

## Features

- 🔒 **Fully Type-Safe** - End-to-end type safety for requests and responses
- 🛣️ **Path Parameters** - Automatic path parameter extraction and validation
- 🔍 **Query Parameters** - Built-in support for search/query parameters
- 🎯 **HTTP Methods** - Support for GET, POST, PUT, PATCH, DELETE
- 🔌 **Adapter Pattern** - Bring your own HTTP client (fetch, axios, etc.)
- 🎣 **Interceptors** - Request, response, and error interceptors
- ⚡ **Lightweight** - Zero dependencies (except for your HTTP adapter)
- 📦 **Tree-Shakeable** - ES modules with minimal bundle size

## Official Adapters

This library uses an adapter pattern, allowing you to use your preferred HTTP client. Official adapters:

- [@dvstack/api-adapter-fetch](../api-adapter-fetch) — Native Fetch API adapter
- [@dvstack/api-adapter-axios](../api-adapter-axios) — Axios adapter

You can also implement your own by extending `HttpAdapter`.

## Installation

```bash
npm install @dvstack/api
# or
pnpm add @dvstack/api
# or
yarn add @dvstack/api
```

## Quick Start

### 1. Define Your API Structure

```typescript
import { ApiDefinition, Endpoint } from '@dvstack/api';

type User = {
	id: string;
	name: string;
	email: string;
};

type CreateUserDto = {
	name: string;
	email: string;
};

type MyApi = ApiDefinition<{
	'/users': {
		get: Endpoint<{ response: User[] }>;
		post: Endpoint<{ response: User; payload: CreateUserDto }>;
	};
	'/users/:userId': {
		get: Endpoint<{ response: User }>;
		put: Endpoint<{ response: User; payload: Partial<CreateUserDto> }>;
		delete: Endpoint<{ response: void }>;
	};
	'/users/:userId/posts': {
		get: Endpoint<{
			response: Post[];
			search: { page: number; limit: number };
		}>;
	};
}>;
```

### 2. Implement an HTTP Adapter

```typescript
import {
	HttpAdapter,
	ResponseConfig,
	RequestConfig,
	ApiError,
} from '@dvstack/api';

class FetchAdapter extends HttpAdapter {
	protected async executeRequest<T>(
		config: RequestConfig,
	): Promise<ResponseConfig<T>> {
		const url = new URL(config.url);

		// Add query parameters
		if (config.search) {
			Object.entries(config.search).forEach(([key, value]) => {
				const values = Array.isArray(value) ? value : [value];
				values.forEach((v) => url.searchParams.append(key, String(v)));
			});
		}

		const response = await fetch(url.toString(), {
			method: config.method.toUpperCase(),
			headers: config.headers as Record<string, string>,
			body: config.payload ? JSON.stringify(config.payload) : undefined,
		});

		if (!response.ok) {
			throw response;
		}

		const data = await response.json();

		return {
			request: config,
			status: response.status,
			data,
			headers: Object.fromEntries(response.headers.entries()),
		};
	}

	protected getApiError(err: unknown, req: RequestConfig): ApiError {
		if (err instanceof Response) {
			return new ApiError(
				err.status,
				Object.fromEntries(err.headers.entries()),
				req,
			);
		}
		return new ApiError(0, {}, req, undefined, err);
	}
}
```

### 3. Create and Use Your API Client

```typescript
import { UnsafeApi } from '@dvstack/api';

const adapter = new FetchAdapter('https://api.example.com', {});
const api = new UnsafeApi<MyApi>(adapter);

// GET request
const users = await api.get('/users');
// users is typed as User[]

// POST request with payload
const newUser = await api.post('/users', {
	name: 'John Doe',
	email: 'john@example.com',
});
// newUser is typed as User

// GET with path parameters
const user = await api.get('/users/:userId', {
	params: { userId: '123' },
});
// user is typed as User

// GET with path and query parameters
const posts = await api.get('/users/:userId/posts', {
	params: { userId: '123' },
	search: { page: 1, limit: 10 },
});
// posts is typed as Post[]

// DELETE request
await api.delete('/users/:userId', {
	params: { userId: '123' },
});
```

## Core Concepts

### API Definition

An API definition describes all available routes and their supported HTTP methods:

```typescript
type ApiDefinition<T = object> = {
	[K in keyof T]: Route<Endpoint>;
};
```

### Endpoint

An endpoint defines the structure of a specific API route:

```typescript
type Endpoint<T = object> = {
	response?: unknown; // Response type
	payload?: unknown; // Request body type
	headers?: Record<string, string | number | boolean>; // Required headers
	search?: Record<string, ValueOrArray<string | number | boolean>>; // Query params
};
```

### Path Parameters

Path parameters are automatically extracted from route paths:

```typescript
// Route: '/users/:userId/posts/:postId'
// TypeScript will require: { params: { userId: string; postId: string } }

await api.get('/users/:userId/posts/:postId', {
	params: { userId: '123', postId: '456' },
});
```

## Interceptors

Add interceptors to modify requests, responses, or handle errors globally:

```typescript
const adapter = new FetchAdapter('https://api.example.com', {
	intercept: {
		// Add authentication to all requests
		request: async (req) => {
			const token = await getAuthToken();
			req.headers['Authorization'] = `Bearer ${token}`;
			return req;
		},

		// Transform responses
		response: async (res) => {
			console.log(`Request to ${res.request.url} completed`);
			return res;
		},

		// Handle errors globally
		error: async (error) => {
			if (error.status === 401) {
				await refreshAuth();
			}
			throw error;
		},
	},
});
```

## Error Handling

All errors are wrapped in an `ApiError` class with detailed information:

```typescript
try {
	const user = await api.get('/users/:userId', {
		params: { userId: '123' },
	});
} catch (error) {
	if (error instanceof ApiError) {
		console.error('Status:', error.status); // HTTP status code
		console.error('Headers:', error.headers); // Response headers
		console.error('Request:', error.request); // Original request config
		console.error('Data:', error.data); // Error response data
		console.error('Raw Error:', error.rawError); // Original error
	}
}
```

## Advanced Usage

### Complex Endpoints with Multiple Options

```typescript
type MyApi = ApiDefinition<{
	'/search': {
		get: Endpoint<{
			response: SearchResult[];
			search: {
				query: string;
				filters: string[]; // Arrays supported
				page?: number; // Optional params
			};
			headers: {
				'X-API-Version': string;
			};
		}>;
	};
}>;

const results = await api.get('/search', {
	search: {
		query: 'typescript',
		filters: ['recent', 'popular'],
		page: 1,
	},
	headers: {
		'X-API-Version': '2.0',
	},
});
```

### Multiple HTTP Adapters

Create different adapters for different APIs:

```typescript
const publicAdapter = new FetchAdapter('https://api.example.com', {});
const authAdapter = new FetchAdapter('https://api.example.com', {
	intercept: {
		request: async (req) => {
			req.headers['Authorization'] = `Bearer ${token}`;
			return req;
		},
	},
});

const publicApi = new UnsafeApi<PublicApi>(publicAdapter);
const authApi = new UnsafeApi<AuthenticatedApi>(authAdapter);
```

### Custom Adapters

Implement adapters for any HTTP client:

```typescript
// Axios adapter
class AxiosAdapter extends HttpAdapter {
	protected async executeRequest<T>(
		config: RequestConfig,
	): Promise<ResponseConfig<T>> {
		const response = await axios({
			method: config.method,
			url: config.url,
			data: config.payload,
			params: config.search,
			headers: config.headers as any,
		});

		return {
			request: config,
			status: response.status,
			data: response.data,
			headers: response.headers,
		};
	}

	protected getApiError(err: unknown, req: RequestConfig): ApiError {
		if (axios.isAxiosError(err) && err.response) {
			return new ApiError(
				err.response.status,
				err.response.headers,
				req,
				err.response.data,
				err,
			);
		}
		return new ApiError(0, {}, req, undefined, err);
	}
}
```

## API Reference

### UnsafeApi

The main API client class.

**Methods:**

- `get<T>(path, options?)`: Perform GET request
- `post<T>(path, payload, options?)`: Perform POST request
- `put<T>(path, payload, options?)`: Perform PUT request
- `patch<T>(path, payload?, options?)`: Perform PATCH request
- `delete<T>(path, options?)`: Perform DELETE request

**Options:**

- `params`: Path parameters
- `search`: Query parameters
- `headers`: Request headers

### HttpAdapter

Abstract base class for HTTP adapters.

**Abstract Methods:**

- `executeRequest<T>(config)`: Execute the HTTP request
- `getApiError(err, req)`: Convert errors to ApiError

**Concrete Methods:**

- `request<T>(method, path, payload, search, headers)`: Orchestrates request with interceptors

### Types

- `ApiDefinition<T>`: Define your API structure
- `Endpoint<T>`: Define endpoint configuration
- `RequestConfig`: HTTP request configuration
- `ResponseConfig<T>`: HTTP response structure
- `ApiError<T>`: Error class with request context
- `HttpMethod`: Union type of supported HTTP methods
- `Route<T>`: Route with HTTP methods
- `ValueOrArray<T>`: Single value or array utility type

## TypeScript Tips

### Strict Type Safety

The library enforces strict type safety:

```typescript
// ✅ Correct - TypeScript knows this endpoint requires payload
await api.post('/users', { name: 'John', email: 'john@example.com' });

// ❌ Error - Missing required payload
await api.post('/users');

// ✅ Correct - TypeScript knows this endpoint requires params
await api.get('/users/:userId', { params: { userId: '123' } });

// ❌ Error - Missing required params
await api.get('/users/:userId');

// ✅ Response is properly typed
const user = await api.get('/users/:userId', { params: { userId: '123' } });
// user.name is string
// user.email is string
```

### Inferring Types from Endpoints

```typescript
import type { ResponseType, RequestPayload } from '@dvstack/api';

type MyApi = ApiDefinition<{
	'/users': {
		post: Endpoint<{ response: User; payload: CreateUserDto }>;
	};
}>;

// Extract response type
type UserResponse = ResponseType<MyApi['/users'], 'post'>; // User

// Extract payload type
type UserPayload = RequestPayload<MyApi['/users'], 'post'>; // CreateUserDto
```

## Contributing

Contributions are welcome! Please read our [Contributing Guide](../../CONTRIBUTING.md) for details.

## License

MIT © [diogoViana95](https://github.com/DvStack/api)

## Links

- [GitHub Repository](https://github.com/DvStack/api)
- [Issue Tracker](https://github.com/DvStack/api/issues)
- [Changelog](./CHANGELOG.md)
