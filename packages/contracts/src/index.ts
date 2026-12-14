export * from "./auth.js";

export interface HealthResponse {
	status: "ok";
}

export interface ApiProblemDetails {
	type: string;
	title: string;
	status: number;
	detail?: string;
	instance?: string;
	code: string;
	fieldErrors?: Record<string, string[]>;
}
