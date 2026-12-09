// Loaded only when a visible record needs the shader.
export const figmaShaderModules = {
	'moving-gradient': () => import('./moving-gradient.ts'),
	'water-caustic': () => import('./water-caustic.ts'),
	'riso-glow': () => import('./riso-glow.ts'),
	'halo-echo': () => import('./halo-echo.ts'),
	'split-tone': () => import('./split-tone.ts'),
	'galaxy-loop': () => import('./galaxy-loop.ts'),
	'galaxy-positioned': () => import('./galaxy-positioned.ts'),
	'oil-slick': () => import('./oil-slick.ts'),
	'oil-slick-animated': () => import('./oil-slick-animated.ts'),
	'compact-disc': () => import('./compact-disc.ts'),
	'silvery-chrome': () => import('./silvery-chrome.ts'),
	'silvery-chrome-animated': () => import('./silvery-chrome-animated.ts')
};
