// Serves the SVGs in src/visuals at /visuals/, so the same files the landing page inlines can be
// linked and reused on their own.
import type { APIRoute, GetStaticPaths } from 'astro';

const files = import.meta.glob<string>('../../visuals/**/*.svg', { query: '?raw', import: 'default', eager: true });

export const getStaticPaths = (() =>
	Object.entries(files).map(([path, body]) => ({
		params: { file: path.replace('../../visuals/', '') },
		props: { body },
	}))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
	new Response(props.body as string, { headers: { 'Content-Type': 'image/svg+xml' } });
