import { Route } from './common';

type ValueOrArray<T> = T | T[];
type EndpointDefinition = {
	response?: unknown;
	payload?: unknown;
	headers?: Record<string, string | number | boolean>;
	search?: Record<string, ValueOrArray<string | number | boolean>>;
};

export type Endpoint<T extends EndpointDefinition = object> = T;

export type ApiDefinition<T = object> = {
	[K in keyof T]: Route<Endpoint>;
};
