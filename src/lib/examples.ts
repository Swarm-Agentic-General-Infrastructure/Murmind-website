import flocking from '../assets/figures/flocking.png';
import qwen from '../assets/figures/qwen3_8b.png';
import traffic from '../assets/figures/traffic.png';
import evolution from '../assets/figures/evolution.png';
import transport from '../assets/figures/transport.png';
import sensors from '../assets/figures/sensors.png';
import viz from '../assets/figures/viz.png';

export interface Example {
	title: string;
	slug: string; // docs page under docs/examples/
	text: string;
	clip?: string; // a clip in public/media (shown as its poster)
	image?: ImageMetadata;
	code?: string; // a short snippet for examples without a figure
}

export const examples: Example[] = [
	{
		title: 'Flocking',
		slug: 'flocking',
		clip: 'flocking',
		text: '10,000 robots, each seeing its 7 nearest neighbors, line up with no coordinator.',
	},
	{
		title: 'Informed flock',
		slug: 'informed-flock',
		clip: 'informed_flock',
		text: 'Model-controlled robots that know the goal lead the swarm there.',
	},
	{
		title: 'Warehouse',
		slug: 'warehouse',
		clip: 'warehouse',
		text: 'A mixed fleet hands items over and spreads news of a blocked aisle.',
	},
	{
		title: 'Evolution',
		slug: 'evolution',
		clip: 'evolution',
		text: 'On fixed food the swarm evolves to settle; on moving food, to travel with it.',
	},
	{
		title: 'Skills learned from experience',
		slug: 'skill-learning',
		code: 'lib.add(p)\nlib.add_eval(r)\nlib.admit(name)',
		text: 'Summarize skills from logs and traits, A/B-test them, offer them by scene.',
	},
	{
		title: 'Collective transport',
		slug: 'transport',
		image: transport,
		text: '400 robots carry heavy discs that need several carriers each.',
	},
	{
		title: 'Sensors',
		slug: 'sensors',
		image: sensors,
		text: 'Lidar, semantic camera, touch, odometry and a range-and-bearing radio on the GPU.',
	},
	{
		title: 'A skill of your own',
		slug: 'custom-skill',
		code: '@murmind.skill(name="orbit", ...)\ndef orbit(i, ctx, p):\n    return v_des, RUNNING',
		text: 'One Warp function becomes a GPU kernel, a validator and a tool for models.',
	},
	{
		title: 'Models',
		slug: 'models',
		code: 'cog.assign(ids, model="Qwen/Qwen3-32B")',
		text: 'Plug in backends, formatters and parsers, and switch models while the world runs.',
	},
	{
		title: 'Learning in a shared world',
		slug: 'rl',
		code: 'obs, reward, done, info = env.step(policy(obs))',
		text: 'A shared policy learns to aggregate, with fast resets from checkpoints.',
	},
	{
		title: 'Scenarios',
		slug: 'scenarios',
		code: 'murmind run flocking.yaml --set vars.n=2000',
		text: 'A whole experiment in one YAML file, with sweeps over seeds and parameters.',
	},
	{
		title: 'Visualization',
		slug: 'viz',
		image: viz,
		text: 'Top-down videos and Rerun replay from a recording.',
	},
];

export const figures = { flocking, qwen, traffic, evolution };
