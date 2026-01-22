export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

export type Route<T> = Partial<Record<HttpMethod, T>>;
