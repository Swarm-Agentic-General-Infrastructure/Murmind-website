// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// Where the site is served. To move to a custom domain, change this one line
// (for example to 'https://murmind.ai/') and add public/CNAME.
const SITE_URL = 'https://swarm-agentic-general-infrastructure.github.io/Murmind-website/';

const { origin, pathname } = new URL(SITE_URL);

export default defineConfig({
	site: origin,
	base: pathname,
	trailingSlash: 'ignore',
	integrations: [
		starlight({
			title: 'Murmind',
			description:
				'Large-scale agent-based simulator for embodied swarms with foundation-model-based controllers.',
			favicon: '/favicon.svg',
			social: [
				{
					icon: 'github',
					label: 'GitHub',
					href: 'https://github.com/Swarm-Agentic-General-Infrastructure/Murmind',
				},
			],
			customCss: ['./src/styles/palette.css', './src/styles/starlight.css'],
			sidebar: [
				{
					label: 'Getting started',
					items: [
						{ label: 'Introduction', slug: 'docs' },
						{ label: 'Installation', slug: 'docs/getting-started/installation' },
						{ label: 'Quickstart', slug: 'docs/getting-started/quickstart' },
					],
				},
				{
					label: 'Tutorials',
					items: [
						{ label: '1. Build a world', slug: 'docs/tutorials/world' },
						{ label: '2. Watch as you build', slug: 'docs/tutorials/watch' },
						{ label: '3. Write a controller', slug: 'docs/tutorials/controller' },
						{ label: '4. Write a skill', slug: 'docs/tutorials/skill' },
						{ label: '5. Collective transport', slug: 'docs/tutorials/transport' },
					],
				},
				{
					label: 'Guides',
					items: [{ label: 'From one robot to a swarm', slug: 'docs/guides/workflow' }],
				},
				{
					label: 'Concepts',
					items: [
						{ label: 'World and physics', slug: 'docs/concepts/world' },
						{ label: 'Agents and attributes', slug: 'docs/concepts/attributes' },
						{ label: 'Fields', slug: 'docs/concepts/fields' },
						{ label: 'Skills', slug: 'docs/concepts/skills' },
						{ label: 'Sensors', slug: 'docs/concepts/sensors' },
						{ label: 'Models', slug: 'docs/concepts/models' },
						{ label: 'Cognition', slug: 'docs/concepts/cognition' },
						{ label: 'Skill learning', slug: 'docs/concepts/skill-learning' },
						{ label: 'Skill libraries and transfer', slug: 'docs/concepts/skill-libraries' },
						{ label: 'Learned skills', slug: 'docs/concepts/learned-skills' },
						{ label: 'Objects and manipulation', slug: 'docs/concepts/objects' },
						{ label: 'Ecology and evolution', slug: 'docs/concepts/ecology' },
						{ label: 'Scenarios and CLI', slug: 'docs/concepts/scenarios' },
						{ label: 'Checkpoints', slug: 'docs/concepts/checkpoints' },
						{ label: 'Reinforcement learning', slug: 'docs/concepts/rl' },
						{ label: 'Visualization and recording', slug: 'docs/concepts/visualization' },
						{ label: 'Export to OpenUSD', slug: 'docs/concepts/usd' },
						{ label: 'Decision logs and datasets', slug: 'docs/concepts/datasets' },
						{ label: 'Fine-tuning', slug: 'docs/concepts/finetune' },
						{ label: 'Extension points', slug: 'docs/concepts/extensions' },
					],
				},
				{
					label: 'Examples',
					items: [
						{ label: 'Flocking', slug: 'docs/examples/flocking' },
						{ label: 'Informed flock', slug: 'docs/examples/informed-flock' },
						{ label: 'Warehouse', slug: 'docs/examples/warehouse' },
						{ label: 'Evolution', slug: 'docs/examples/evolution' },
						{ label: 'Skills learned from experience', slug: 'docs/examples/skill-learning' },
						{ label: 'Skill libraries that evolve', slug: 'docs/examples/skill-evolution' },
						{ label: 'Learned skills and fine-tuning', slug: 'docs/examples/skills-finetune' },
						{ label: 'Collective transport', slug: 'docs/examples/transport' },
						{ label: 'Foraging', slug: 'docs/examples/foraging' },
						{ label: 'Sensors', slug: 'docs/examples/sensors' },
						{ label: 'A skill of your own', slug: 'docs/examples/custom-skill' },
						{ label: 'Models', slug: 'docs/examples/models' },
						{ label: 'Fine-tuning', slug: 'docs/examples/finetune' },
						{ label: 'Learning in a shared world', slug: 'docs/examples/rl' },
						{ label: 'Scenarios', slug: 'docs/examples/scenarios' },
						{ label: 'Visualization', slug: 'docs/examples/viz' },
					],
				},
			],
		}),
	],
});
