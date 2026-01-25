<p align="center">
	<img src="./api_logo.png" alt="dvstack/api logo" width="180" />
</p>

# dvstack/api

A monorepo for a fully type-safe, flexible HTTP API client for TypeScript, supporting adapters for different HTTP clients (fetch, axios, etc.).

## Features

- 🔒 End-to-end type safety for requests and responses
- 🛣️ Path and query parameter support
- 🔌 Adapter pattern (fetch, axios, custom)
- 🎣 Interceptors for requests, responses, and errors
- 📦 Modular packages for easy integration

## Packages

- [`packages/api`](./packages/api) — Core type-safe API client
- [`packages/api-adapter-fetch`](./packages/api-adapter-fetch) — Fetch API adapter
- [`packages/api-adapter-axios`](./packages/api-adapter-axios) — Axios adapter

See each package's README for usage and API details.

## Getting Started

Install the core and an adapter in your project:

```sh
pnpm add @dvstack/api @dvstack/api-adapter-fetch
# or use @dvstack/api-adapter-axios
```

See [packages/api/README.md](./packages/api/README.md) for full documentation and examples.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT
