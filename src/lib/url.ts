/** A path inside the site, with the configured base (GitHub Pages subpath or a custom domain root). */
export function url(path = ''): string {
	const base = import.meta.env.BASE_URL.replace(/\/$/, '');
	return `${base}/${path.replace(/^\//, '')}`;
}

export const GITHUB = 'https://github.com/Swarm-Agentic-General-Infrastructure/Murmind';
