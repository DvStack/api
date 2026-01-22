import { RestAdapter } from './adapter';
import { ApiRoutes } from './types';

type ApiOptions = {
	base: string;
	adapter?: RestAdapter;
};

export class Api<
	TModel extends ApiRoutes<TAPITypes>,
	TAPITypes = Record<string, unknown>,
> {
	private readonly restAdapter: RestAdapter;
	private readonly base: string;
	constructor(options: ApiOptions) {
		this.base = options.base;
		this.restAdapter = options.adapter!;
	}
}
