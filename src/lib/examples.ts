import flocking from '../assets/figures/flocking.png';
import qwen from '../assets/figures/qwen3_8b.png';
import traffic from '../assets/figures/traffic.png';
import evolution from '../assets/figures/evolution.png';
import transport from '../assets/figures/transport.png';
import sensors from '../assets/figures/sensors.png';
import viz from '../assets/figures/viz.png';
import skillLearning from '../assets/figures/skill_learning.png';
import customSkill from '../assets/figures/custom_skill.png';
import models from '../assets/figures/models.png';
import rl from '../assets/figures/rl.png';
import scenarios from '../assets/figures/scenarios.png';
import finetune from '../assets/figures/finetune.png';
import foraging from '../assets/figures/foraging.png';
import skillsFinetune from '../assets/figures/skills_finetune.png';

export interface Example {
	title: string;
	slug: string; // docs page under docs/examples/
	text: string;
	clip?: string; // a clip in public/media (shown as its poster)
	image?: ImageMetadata; // a figure on a white plot background
	cover?: ImageMetadata; // a 16:9 dark cover that fills the thumbnail
	code?: string; // a short snippet for examples without a figure
}

export const examples: Example[] = [
	{
		title: 'Flocking',
		slug: 'flocking',
		clip: 'flocking',
		text: '10,000 robots, each seeing its 7 nearest neighbors, line up.',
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
		cover: skillLearning,
		text: 'Summarize skills from logs and traits, A/B-test them, offer them by scene.',
	},
	{
		title: 'Collective transport',
		slug: 'transport',
		image: transport,
		text: '400 robots carry heavy discs that need several carriers each.',
	},
	{
		title: 'Foraging',
		slug: 'foraging',
		cover: foraging,
		text: 'Robots leave a central nest, find seeds and carry them home, recruiting others by radio.',
	},
	{
		title: 'Skill libraries that evolve',
		slug: 'skill-evolution',
		code: 'libs = SkillLibraries(n, base=BASE)\ntr = SkillTransfer(libs, triggers=[ModelShares()])\ncog = Cognition(world, ctrls, offer=libs.offer,\n                transfer=tr)\nlibs.next_generation(deliveries)',
		text: 'Every forager carries its own skill library, inherited, varied, selected and passed to neighbors.',
	},
	{
		title: 'Learned skills and fine-tuning',
		slug: 'skills-finetune',
		cover: skillsFinetune,
		text: '20 Qwen3-8B robots: learned skills double deliveries, fine-tuning on primitives adds 28%.',
	},
	{
		title: 'Sensors',
		slug: 'sensors',
		image: sensors,
		text: 'Lidar, semantic camera, touch, odometry, a range-and-bearing radio and images for vision-language models on the GPU.',
	},
	{
		title: 'A skill of your own',
		slug: 'custom-skill',
		cover: customSkill,
		text: 'One Warp function becomes a GPU kernel, a validator and a tool for models.',
	},
	{
		title: 'Models',
		slug: 'models',
		cover: models,
		text: 'Plug in backends, formatters and parsers, and switch models while the world runs.',
	},
	{
		title: 'Fine-tuning',
		slug: 'finetune',
		cover: finetune,
		text: 'Decision logs train a LoRA adapter for Qwen3-8B, served back to the robots.',
	},
	{
		title: 'Learning in a shared world',
		slug: 'rl',
		cover: rl,
		text: 'A shared policy learns to aggregate, with fast resets from checkpoints.',
	},
	{
		title: 'Scenarios',
		slug: 'scenarios',
		cover: scenarios,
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
