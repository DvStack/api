# @dvstack/api-adapter-fetch

HTTP adapter for [dvstack/api](https://github.com/DvStack/api) using the native Fetch API.

> **Note:** This adapter is not a standalone HTTP client. It must be used together with [`@dvstack/api`](https://github.com/DvStack/api).

## Installation

```sh
pnpm add @dvstack/api-adapter-fetch
# or
npm install @dvstack/api-adapter-fetch
# or
yarn add @dvstack/api-adapter-fetch
```

## Usage

```ts
import { FetchAdapter } from '@dvstack/api-adapter-fetch';
import { UnsafeApi } from '@dvstack/api';

const adapter = new FetchAdapter('https://api.example.com', {});
const api = new UnsafeApi(adapter);

// Example GET request
const users = await api.get('/users');
console.log(users);
```

## API

### `FetchAdapter`

- Extends the `HttpAdapter` from `@dvstack/api`.
- Uses the native Fetch API for HTTP requests.
- Handles request methods, headers, query params, and JSON payloads.
- Converts fetch errors and failed responses into `ApiError` instances.

#### Constructor

```
new FetchAdapter(baseUrl: string, options: AdapterOptions)
```

#### Methods

- `request(method, url, payload?, headers?, search?)`: Performs an HTTP request.
- Handles JSON serialization and response parsing.

## License

MIT
