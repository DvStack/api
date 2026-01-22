type EndpointDefinition = {
	response?: unknown;
	payload?: unknown;
	captcha?: boolean;
	headers?: Record<string, string | number | boolean>;
	search?: Record<string, string | number | boolean>;
};

export type Endpoint<T extends EndpointDefinition = object> = T;

type Route = {
	get?: Endpoint;
	post?: Endpoint;
	put?: Endpoint;
	patch?: Endpoint;
	delete?: Endpoint;
};

export type ApiRoutes<T = object> = {
	[K in keyof T]: Route;
};

type And<A extends boolean, B extends boolean> = A extends true
	? B extends true
		? true
		: false
	: false;

type IsNeverOrUndefined<T> = [T] extends [never]
	? true
	: [T] extends [undefined]
		? true
		: false;

type OmitNever<T> = {
	[K in keyof T as T[K] extends never ? never : K]: T[K];
};

type DefaultNever<T> = [T] extends [undefined]
	? never
	: [T] extends [never]
		? never
		: T;

interface RequestParameters<
	TParams,
	TSearch,
	TCaptcha extends boolean | undefined,
	THeaders,
> {
	params: DefaultNever<TParams>;
	search: DefaultNever<TSearch>;
	captcha: TCaptcha extends true
		? {
				token: string | null | undefined;
				challenge: boolean;
			}
		: never;
	headers: DefaultNever<THeaders>;
}

type GetOrNever<T, K extends keyof never> = K extends keyof T ? T[K] : never;

export type RequestOptionsforPath<
	TConfig extends Endpoint<EndpointDefinition>,
	TPATH extends PropertyKey,
	TPARAMS = PathParams<TPATH>,
> =
	And<
		IsNeverOrUndefined<GetOrNever<TConfig, 'headers'>>,
		And<
			And<
				IsNeverOrUndefined<TPARAMS>,
				IsNeverOrUndefined<GetOrNever<TConfig, 'search'>>
			>,
			TConfig['captcha'] extends true ? false : true
		>
	> extends true
		? never
		: OmitNever<
				RequestParameters<
					TPARAMS,
					GetOrNever<TConfig, 'search'>,
					GetOrNever<TConfig, 'captcha'>,
					GetOrNever<TConfig, 'headers'>
				>
			>;

type ConfigForMethod<T extends Partial<EndpointDefinition> | undefined> =
	T extends undefined ? EndpointDefinition : T;

export type ConfigsForGet<
	TENDPOINTS extends ApiRoutes<Record<string, unknown>>,
	TPATHS extends keyof TENDPOINTS,
> = ConfigForMethod<TENDPOINTS[TPATHS]['get']>;

export type ConfigsForPost<
	TENDPOINTS extends ApiRoutes<Record<string, unknown>>,
	TPATHS extends keyof TENDPOINTS,
> = ConfigForMethod<TENDPOINTS[TPATHS]['post']>;

export type ConfigsForPut<
	TENDPOINTS extends ApiRoutes<Record<string, unknown>>,
	TPATHS extends keyof TENDPOINTS,
> = ConfigForMethod<TENDPOINTS[TPATHS]['put']>;

export type ConfigsForDelete<
	TENDPOINTS extends ApiRoutes<Record<string, unknown>>,
	TPATHS extends keyof TENDPOINTS,
> = ConfigForMethod<TENDPOINTS[TPATHS]['delete']>;

export type ConfigsForPatch<
	TENDPOINTS extends ApiRoutes<Record<string, unknown>>,
	TPATHS extends keyof TENDPOINTS,
> = ConfigForMethod<TENDPOINTS[TPATHS]['patch']>;

export type ResponseResponse<T extends EndpointDefinition> = T['response'];
export type RequestPayload<T extends EndpointDefinition> = T['payload'];

export type PathsForMethod<T extends ApiRoutes, TMethod extends keyof Route> = {
	[K in keyof T]: GetOrNever<T[K], TMethod> extends never ? never : K;
}[keyof T];

type TrimSlash<T extends PropertyKey> = T extends `${infer S}/`
	? TrimSlash<S>
	: T;

type PathParams<T extends PropertyKey> =
	TrimSlash<T> extends `${string}:${infer Param}/${infer Rest}`
		? { [K in Param | keyof PathParams<`/${Rest}`>]: string | number | boolean }
		: TrimSlash<T> extends `${string}:${infer Param}`
			? { [K in Param]: string | number | boolean }
			: never;
