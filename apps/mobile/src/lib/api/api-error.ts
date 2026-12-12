import type { ApiProblemDetails } from "@igneris/contracts";

export class ApiError extends Error {
	constructor(public readonly problem: ApiProblemDetails) {
		super(problem.detail ?? problem.title);

		this.name = "ApiError";
	}
}

export function isApiProblemDetails(value: unknown): value is ApiProblemDetails {
	return (
		typeof value === "object" &&
		value !== null &&
		"type" in value &&
		typeof value.type === "string" &&
		"title" in value &&
		typeof value.title === "string" &&
		"status" in value &&
		typeof value.status === "number" &&
		"code" in value &&
		typeof value.code === "string"
	);
}
