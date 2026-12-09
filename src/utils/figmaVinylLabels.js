// Center label designs from the editable Figma masters on 481:580.
// Artwork exports also serve as loading and device fallbacks for live labels.
const images = import.meta.globEager('../assets/vinyl-labels/*.png');

export function figmaLabelArtwork(playlistId) {
	return images[`../assets/vinyl-labels/${playlistId}.png`]?.default;
}

export const figmaLabelColors = {
	'dancing-in-the-closet': '#c181c6',
	'waves-of-nostalgia-2': '#93d07b',
	'ehlers-cyberpunk-one': '#172a47',
	'after-dark': '#d9d6d1',
	'bartmann-making-soundtracks': '#f2d74a',
	bassic: '#51312f',
	'open-goldberg-variations': '#cdd2cd',
	'bartmann-public-domain-one': '#000000',
	'john-bartmann-moody-beats': '#b1b5bb',
	'not-jam-one': '#ffffff',
	'shine-burst': '#f7c3a1',
	'tad-lofi-compilation': '#bf8979',
	'half-of-me': '#415345',
	'bartmann-happy-trappy': '#151513',
	'iamoneabe-lofi-selections': '#513d4f',
	'neon-collapse-vol-1': '#b5b4a7'
};

export const figmaLabelGlass = {
	'ehlers-cyberpunk-two': {
		radius: 0,
		refraction: 0.67,
		depth: 35,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 0.41,
		splay: 0
	},
	'beats-from-the-crypt': {
		radius: 0,
		refraction: 0.67,
		depth: 35,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 0.41,
		splay: 0
	},
	'orphaned-media': {
		radius: 4,
		refraction: 0.8,
		depth: 20,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 0.5,
		splay: 0,
		tintColor: '#514e45',
		tintOpacity: 0.2
	},
	'power-pop': {
		radius: 10,
		refraction: 0.4,
		depth: 100,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 1,
		splay: 1,
		tintColor: '#ffffff',
		tintOpacity: 0.1,
		source: 'label',
		mask: figmaLabelArtwork('label-rim-mask')
	},
	'the-society-of-the-spectral': {
		radius: 0,
		refraction: 0.34,
		depth: 32,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 0.5,
		splay: 1,
		tintColor: '#a5c6ab',
		tintOpacity: 0.2
	},
	'to-chill-and-stay-awake': {
		radius: 4,
		refraction: 0.81,
		depth: 20,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 0.5,
		splay: 0,
		tintColor: '#ffffff',
		tintOpacity: 0.1
	},
	'abstraction-loop-selections': {
		radius: 95,
		refraction: 0.39,
		depth: 100,
		lightAngle: -45,
		lightIntensity: 0.8,
		dispersion: 1,
		splay: 0
	},
	'summer-aesthetics-2020': {
		radius: 0,
		refraction: 0.32,
		depth: 15,
		lightAngle: -45,
		lightIntensity: 0.55,
		dispersion: 0.18,
		splay: 0,
		strokeColor: '#f5f1e9',
		strokeOpacity: 0.2,
		strokeWidth: 3
	}
};

function labelTreatment(playlistId, options) {
	return {
		kind: 'figma',
		designWidth: 160,
		image: figmaLabelArtwork(playlistId),
		color: figmaLabelColors[playlistId] ?? '#5d535a',
		...options
	};
}

export const figmaLabelTreatments = {
	// Astral Map
	'astrolabe-vol-1': labelTreatment('astrolabe-vol-1', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				kind: 'solid',
				color: '#adc7d2'
			},
			{
				shader: 'riso-glow',
				premultiplied: true,
				properties: {
					grainPhase: 0,
					colourPhase: 0,
					blobPhase: 0,
					texture: 11,
					transform: {
						x: 50,
						y: 50,
						radius: 68.7760315,
						angle: -2.4832344
					},
					zoom: 1,
					colours: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.9420823,
									g: 0.039507,
									b: 0.7244328,
									a: 1
								}
							},
							{
								position: 0.5,
								color: {
									r: 0.3254902,
									g: 0.4470588,
									b: 0.6352941,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.2627451,
									g: 0.2745098,
									b: 0.4352941,
									a: 1
								}
							}
						]
					}
				},
				opacity: 0.6,
				motion: {
					property: 'blobPhase',
					amplitude: 22,
					periodMs: 7600
				}
			}
		]
	}),
	// Circuit Bloom
	'post-morphose': labelTreatment('post-morphose', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				shader: 'silvery-chrome-animated',
				premultiplied: true,
				properties: {
					contrast: 11,
					softness: 95,
					reflectionAngle: -80,
					silverTint: {
						r: 0.8,
						g: 0.85,
						b: 0.9,
						a: 1
					}
				}
			},
			{
				shader: 'silvery-chrome',
				premultiplied: true,
				properties: {
					contrast: 84,
					softness: 24,
					reflectionAngle: -32,
					silverTint: {
						r: 0.8,
						g: 0.85,
						b: 0.9,
						a: 1
					}
				},
				motion: {
					property: 'reflectionAngle',
					amplitude: 36,
					periodMs: 9300
				},
				mask: figmaLabelArtwork('label-rim-mask')
			}
		]
	}),
	// Circuit Breakers
	'bartmann-robot-space-rock': labelTreatment('bartmann-robot-space-rock', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				shader: 'compact-disc',
				premultiplied: true,
				properties: {
					reflectionStrength: 0,
					reflectionAngle: 32,
					reflectionWidth: 0.32,
					silverBase: {
						r: 0.2509804,
						g: 0.254902,
						b: 0.2392157,
						a: 1
					},
					rainbowIntensity: 1,
					hueShift: 0,
					brightness: 1
				},
				motion: {
					property: 'reflectionAngle',
					amplitude: 45,
					periodMs: 8900
				}
			}
		]
	}),
	// Concrete Heat
	'eldorado-beats-2019': labelTreatment('eldorado-beats-2019', {
		fallbackMotion: 'stroke',
		strokeWidth: 7.25,
		sheenStrength: 0.3,
		fills: [
			{
				kind: 'solid',
				color: '#031624'
			},
			{
				shader: 'silvery-chrome',
				premultiplied: true,
				properties: {
					contrast: 84,
					softness: 24,
					reflectionAngle: -32,
					silverTint: {
						r: 0.8,
						g: 0.85,
						b: 0.9,
						a: 1
					}
				},
				motion: {
					property: 'reflectionAngle',
					amplitude: 36,
					periodMs: 9300
				},
				mask: figmaLabelArtwork('label-rim-mask')
			}
		]
	}),
	// Electric Daydream
	'power-pop': labelTreatment('power-pop', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				kind: 'image',
				image: figmaLabelArtwork('electric-photo')
			},
			{
				shader: 'compact-disc',
				premultiplied: true,
				properties: {
					reflectionStrength: 1.29,
					reflectionAngle: 351,
					reflectionWidth: 0.3,
					silverBase: {
						r: 0.76,
						g: 0.79,
						b: 0.82,
						a: 1
					},
					rainbowIntensity: 0.46,
					hueShift: 0,
					brightness: 1.23
				},
				opacity: 0.2,
				motion: {
					property: 'reflectionAngle',
					amplitude: 50,
					periodMs: 9600
				}
			}
		]
	}),
	// Float On
	'7tuJKZre2zfUdz0ERsqR1L': labelTreatment('7tuJKZre2zfUdz0ERsqR1L', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 2.2,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 1,
									g: 1,
									b: 1,
									a: 1
								}
							},
							{
								position: 0.4,
								color: {
									r: 0.8116551,
									g: 0.7829953,
									b: 0.9358473,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.499662,
									g: 0.1775485,
									b: 0.3765009,
									a: 1
								}
							}
						]
					},
					gradientBalance: -0.24,
					material: 0,
					morphSpeed: 3.74,
					detail: 1.2,
					twist: 0.04,
					zoom: 40,
					gradientMethod: 0,
					warp: 0.2,
					rotationSpeed: 12
				}
			}
		]
	}),
	// Midnight Broadcast
	'straight-to-vhs': labelTreatment('straight-to-vhs', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.16
	}),
	// Neon Undertow
	'the-flood': labelTreatment('the-flood', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				shader: 'compact-disc',
				premultiplied: true,
				properties: {
					reflectionStrength: 0,
					reflectionAngle: 32,
					reflectionWidth: 0.05,
					silverBase: {
						r: 0.76,
						g: 0.79,
						b: 0.82,
						a: 1
					},
					rainbowIntensity: 0.46,
					hueShift: 198,
					brightness: 1
				},
				motion: {
					property: 'reflectionAngle',
					amplitude: 50,
					periodMs: 10100
				}
			}
		]
	}),
	// Saltwater Daydreams
	'public-domain-lo-fi-2': labelTreatment('public-domain-lo-fi-2', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.17,
		fills: [
			{
				shader: 'compact-disc',
				premultiplied: true,
				properties: {
					reflectionStrength: 0.21,
					reflectionAngle: 360,
					reflectionWidth: 1,
					silverBase: {
						r: 0.76,
						g: 0.79,
						b: 0.82,
						a: 1
					},
					rainbowIntensity: 0.04,
					hueShift: 360,
					brightness: 1.51
				},
				motion: {
					property: 'reflectionAngle',
					amplitude: 43,
					periodMs: 11300
				}
			}
		]
	}),
	// Sunday Overdrive
	'zane-new-peach-radio': labelTreatment('zane-new-peach-radio', {
		fallbackMotion: 'stroke',
		strokeWidth: 7.25,
		sheenStrength: 0.3,
		fills: [
			{
				kind: 'solid',
				color: '#ffffff'
			},
			{
				shader: 'silvery-chrome-animated',
				premultiplied: true,
				properties: {
					contrast: 0,
					softness: 95,
					reflectionAngle: -64,
					silverTint: {
						r: 1,
						g: 0.126108,
						b: 0.7890606,
						a: 1
					}
				},
				mask: figmaLabelArtwork('label-rim-mask')
			}
		]
	}),
	// Tail Lights
	'we-drove-all-night': labelTreatment('we-drove-all-night', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.18
	}),
	// Weightless
	'space-sleep-meditation': labelTreatment('space-sleep-meditation', {
		fallbackMotion: 'sheen',
		sheenStrength: 0.2
	})
};
