/*
 * Where the server finds the API, and the address the site is reached at. next.config.ts reads
 * this too. Only for the server: the browser is never given these variables.
 */
export const API_ORIGIN = process.env.API_ORIGIN ?? 'http://localhost:8080';
export const APP_ORIGIN = process.env.APP_ORIGIN ?? 'http://localhost:3000';
