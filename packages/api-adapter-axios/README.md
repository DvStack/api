# @dvstack/api-adapter-axios

HTTP adapter for [dvstack/api](https://github.com/DvStack/api) using [Axios](https://axios-http.com/).

> **Note:** This adapter is not a standalone HTTP client. It must be used together with [`@dvstack/api`](https://github.com/DvStack/api).

## Installation

```sh
pnpm add @dvstack/api-adapter-axios
# or
npm install @dvstack/api-adapter-axios
# or
yarn add @dvstack/api-adapter-axios
```

## Usage

```ts
import { AxiosAdapter } from '@dvstack/api-adapter-axios';
import { UnsafeApi } from '@dvstack/api';

const adapter = new AxiosAdapter('https://api.example.com', {});
const api = new UnsafeApi(adapter);

// Example GET request
const users = await api.get('/users');
console.log(users);
```

## API

### `AxiosAdapter`

- Extends the `HttpAdapter` from `@dvstack/api`.
- Uses Axios for HTTP requests.
- Handles request methods, headers, query params, and JSON payloads.
- Converts Axios errors and failed responses into `ApiError` instances.

#### Constructor

```
new AxiosAdapter(baseUrl: string, options: AdapterOptions)
```

#### Methods

- `request(method, url, payload?, headers?, search?)`: Performs an HTTP request.
- Handles JSON serialization and response parsing.

## License

MIT
