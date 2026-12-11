export type QueryParamPrimitive = string | number | boolean | null | undefined;
export type QueryParamValue = QueryParamPrimitive | QueryParamPrimitive[];

export function buildQueryString(params: Record<string, QueryParamValue>): string {
	const searchParams = new URLSearchParams();

	for (const [key, rawValue] of Object.entries(params)) {
		if (rawValue === undefined || rawValue === null || rawValue === '') {
			continue;
		}
		if (Array.isArray(rawValue)) {
			for (const item of rawValue) {
				if (item !== undefined && item !== null && item !== '') {
					searchParams.append(key, String(item));
				}
			}
		} else {
			searchParams.set(key, String(rawValue));
		}
	}

	const serialized = searchParams.toString();
	return serialized ? `?${serialized}` : '';
}
