// Vinyl body artwork from the editable Figma masters on 481:580.
// Native layers use the source shader and its saved controls. When Figma's
// library source is unavailable, animate the exact exported artwork instead.
const images = import.meta.globEager('../assets/vinyl-artwork/*.{png,webp}');

function artwork(name) {
	const path = `../assets/vinyl-artwork/${name}`;
	return (images[`${path}.png`] ?? images[`${path}.webp`]).default;
}

export const figmaVinylTreatments = {
	// After the Grid
	'ehlers-cyberpunk-two': {
		kind: 'figma',
		image: artwork('ehlers-cyberpunk-two'),
		fallbackMotion: 'pulse'
	},
	// Astral Map
	'astrolabe-vol-1': {
		kind: 'figma',
		image: artwork('astrolabe-vol-1'),
		fallbackMotion: 'flow',
		fills: [
			{ kind: 'image', image: artwork('astrolabe-vol-1-base') },
			{
				shader: 'riso-glow',
				opacity: 0.6,
				premultiplied: true,
				properties: {
					grainPhase: 0,
					colourPhase: 0,
					blobPhase: 0,
					texture: 50,
					transform: {
						x: 75.0680008,
						y: 55.6354408,
						radius: 53.9059296,
						angle: -91.9549484
					},
					zoom: 1,
					colours: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.95,
									g: 0.35,
									b: 0.6,
									a: 1
								}
							},
							{
								position: 0.5,
								color: {
									r: 0.3,
									g: 0.6,
									b: 0.95,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.95,
									g: 0.85,
									b: 0.3,
									a: 1
								}
							}
						]
					}
				},
				motion: {
					property: 'blobPhase',
					amplitude: 22,
					periodMs: 7600
				}
			}
		]
	},
	// Basement Shadows
	'beats-from-the-crypt': { kind: 'image', image: artwork('beats-from-the-crypt') },
	// Bedroom Strobe
	'dancing-in-the-closet': {
		kind: 'figma',
		image: artwork('dancing-in-the-closet'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 3.8499999,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.627451,
									g: 0.8392157,
									b: 1,
									a: 1
								}
							},
							{
								position: 0.52,
								color: {
									r: 0.5686275,
									g: 0.6470588,
									b: 0.7490196,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.8941177,
									g: 0.3019608,
									b: 0.8039216,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0.12,
					material: 0,
					morphSpeed: 3.74,
					detail: 3,
					twist: 0.04,
					zoom: 40,
					gradientMethod: 0,
					warp: 0.86,
					rotationSpeed: 12
				}
			}
		]
	},
	// Chrome Teeth
	'phonk-aura-farming': {
		kind: 'figma',
		image: artwork('phonk-aura-farming'),
		fallbackMotion: 'shimmer'
	},
	// Circuit Bloom
	'post-morphose': { kind: 'figma', image: artwork('post-morphose'), fallbackMotion: 'flow' },
	// Circuit Breakers
	'bartmann-robot-space-rock': { kind: 'image', image: artwork('bartmann-robot-space-rock') },
	// Concrete Heat
	'eldorado-beats-2019': {
		kind: 'figma',
		image: artwork('eldorado-beats-2019'),
		fallbackMotion: 'shimmer'
	},
	// Dust on Tape
	'orphaned-media': {
		kind: 'figma',
		image: artwork('orphaned-media'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 3.3,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.9098039,
									g: 0.8392157,
									b: 0.6313726,
									a: 1
								}
							},
							{
								position: 0.48,
								color: {
									r: 0.7137255,
									g: 0.6313726,
									b: 0.4980392,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.4392157,
									g: 0.3333333,
									b: 0.2784314,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0,
					material: 0,
					morphSpeed: 3.74,
					detail: 3.45,
					twist: 0.34,
					zoom: 82,
					gradientMethod: 0,
					warp: 0.64,
					rotationSpeed: 12
				}
			}
		]
	},
	// Electric Daydream
	'power-pop': { kind: 'image', image: artwork('power-pop') },
	// Float On
	'7tuJKZre2zfUdz0ERsqR1L': {
		kind: 'figma',
		image: artwork('7tuJKZre2zfUdz0ERsqR1L'),
		fallbackMotion: 'flow',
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
									g: 0.9411765,
									b: 0.6941177,
									a: 1
								}
							},
							{
								position: 0.4,
								color: {
									r: 0.6392157,
									g: 0.6039216,
									b: 0.7921569,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.9843137,
									g: 0.3176471,
									b: 0.7294118,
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
	},
	// Ghost Signals
	'the-society-of-the-spectral': {
		kind: 'figma',
		image: artwork('the-society-of-the-spectral'),
		fallbackMotion: 'drift',
		fills: [
			{
				shader: 'galaxy-positioned',
				premultiplied: true,
				properties: {
					gradientStart: {
						r: 0.1498039,
						g: 0.212549,
						b: 0.2180392,
						a: 1
					},
					galaxyRotation: 11.1000004,
					loopDuration: 12,
					nebulaCenter: {
						x: 50,
						y: 50
					},
					starDensity: 0.3,
					nebulaColor: {
						r: 0.6413333,
						g: 0.9067451,
						b: 0.6952157,
						a: 1
					},
					movementSpeed: 1,
					gradientEnd: {
						r: 0.0112941,
						g: 0.0192941,
						b: 0.0462745,
						a: 1
					},
					starSize: 0.44
				}
			}
		]
	},
	// Half Awake
	'to-chill-and-stay-awake': {
		kind: 'figma',
		image: artwork('to-chill-and-stay-awake'),
		layerMotion: {
			durationMs: 2000,
			opacity: [
				[0, 1],
				[0.42, 0.76],
				[1, 1]
			],
			rotation: [
				[0, 0],
				[0.5, 7],
				[1, 0]
			]
		},
		fills: [
			{
				shader: 'halo-echo',
				premultiplied: true,
				properties: {
					accentColor: { r: 1, g: 1, b: 1, a: 1 },
					highlightColor: { r: 1, g: 1, b: 1, a: 1 },
					baseColor: { r: 0, g: 0, b: 0, a: 1 },
					backgroundColor: {
						r: 0.012770405039191246,
						g: 0.1179884597659111,
						b: 0.166748046875,
						a: 1
					},
					archHeight: 79,
					density: 240,
					speed: 50,
					thickness: 206,
					arcCount: 4,
					pointerResponse: 20,
					dotSize: 64,
					arcGap: 15
				}
			}
		]
	},
	// Heat Haze FM
	'summer-aesthetics-2020': {
		kind: 'figma',
		image: artwork('summer-aesthetics-2020'),
		fallbackMotion: 'flow'
	},
	// Low Orbit
	'minimal-ambient-bounce': {
		kind: 'figma',
		image: artwork('minimal-ambient-bounce'),
		fallbackMotion: 'flow'
	},
	// Midnight Broadcast
	'straight-to-vhs': { kind: 'figma', image: artwork('straight-to-vhs'), fallbackMotion: 'flow' },
	// Neon Afterglow
	'waves-of-nostalgia-2': {
		kind: 'figma',
		image: artwork('waves-of-nostalgia-2'),
		fallbackMotion: 'drift',
		fills: [
			{
				shader: 'galaxy-loop',
				premultiplied: true,
				properties: {
					gradientStart: {
						r: 0.1909804,
						g: 0.16,
						b: 0.3713726,
						a: 1
					},
					galaxyRotation: 7.4000001,
					loopDuration: 12,
					starDensity: 0.3,
					nebulaColor: {
						r: 0.8709019,
						g: 0.4476863,
						b: 0.8422745,
						a: 1
					},
					movementSpeed: 1,
					gradientEnd: {
						r: 0.0178824,
						g: 0.0127059,
						b: 0.0636863,
						a: 1
					},
					starSize: 0.2
				}
			}
		]
	},
	// Neon Undertow
	'the-flood': {
		kind: 'figma',
		image: artwork('the-flood'),
		fallbackMotion: 'ripple',
		fills: [
			{
				shader: 'water-caustic',
				premultiplied: true,
				properties: {
					center: {
						x: 29.2557316,
						y: 66.0069962
					},
					scale: 3.51,
					playhead: 46.1100006,
					highlightColor: {
						r: 0.9674497,
						g: 0.9047674,
						b: 0.9729004,
						a: 1
					},
					waterColor: {
						r: 0.4509804,
						g: 0.3529412,
						b: 0.4705882,
						a: 1
					},
					intensity: 0.47
				},
				motion: {
					property: 'playhead',
					amplitude: 11,
					periodMs: 8500
				}
			}
		]
	},
	// Neon Underworld
	'ehlers-cyberpunk-one': {
		kind: 'figma',
		image: artwork('ehlers-cyberpunk-one'),
		fallbackMotion: 'shimmer',
		fills: [{ kind: 'image', image: artwork('ehlers-cyberpunk-one-base') }],
		effects: [
			{
				shader: 'split-tone',
				properties: {
					animationEnabled: true,
					balance: 0,
					highlightStrength: 1,
					colourShiftAmount: 0.65,
					overallMix: 1,
					preserveLuminance: true,
					shadowStrength: 0.62,
					highlightColor: {
						r: 0.4333636,
						g: 0.0086227,
						b: 0.4680364,
						a: 1
					},
					lightingAmount: 0.35,
					softness: 0.31,
					animationSpeed: 1,
					shadowColor: {
						r: 0,
						g: 1,
						b: 1,
						a: 1
					}
				}
			}
		]
	},
	// Night Shift
	'after-dark': {
		kind: 'figma',
		image: artwork('after-dark'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 3.3,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 1,
									g: 0.8235294,
									b: 0.5411765,
									a: 1
								}
							},
							{
								position: 0.48,
								color: {
									r: 0.5686275,
									g: 0.6470588,
									b: 0.7490196,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.2862745,
									g: 0.2078431,
									b: 0.3882353,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0,
					material: 0,
					morphSpeed: 3.74,
					detail: 1.2,
					twist: 0.04,
					zoom: 110,
					gradientMethod: 0,
					warp: 0.64,
					rotationSpeed: 12
				}
			}
		]
	},
	// Offbeat Avenue
	'bartmann-making-soundtracks': {
		kind: 'figma',
		image: artwork('bartmann-making-soundtracks'),
		fallbackMotion: 'drift'
	},
	// Pixel Daydreams
	'abstraction-loop-selections': {
		kind: 'figma',
		image: artwork('abstraction-loop-selections'),
		fallbackMotion: 'shimmer',
		fills: [
			{
				shader: 'compact-disc',
				premultiplied: true,
				properties: {
					reflectionStrength: 0.36,
					reflectionAngle: 55,
					reflectionWidth: 0.24,
					silverBase: {
						r: 0.76,
						g: 0.79,
						b: 0.82,
						a: 1
					},
					rainbowIntensity: 0.65,
					hueShift: 67,
					brightness: 1.15
				},
				motion: {
					property: 'reflectionAngle',
					amplitude: 50,
					periodMs: 9600
				}
			}
		]
	},
	// Pocket Groove
	bassic: {
		kind: 'figma',
		image: artwork('bassic'),
		fallbackMotion: 'shimmer',
		fills: [
			{
				kind: 'solid',
				color: {
					r: 0.2649301,
					g: 0.2334866,
					b: 0.2298585
				}
			},
			{
				shader: 'oil-slick-animated',
				premultiplied: true,
				properties: {
					rainbow: {
						stops: [
							{
								position: 0,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							},
							{
								position: 0.16,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							},
							{
								position: 0.31,
								color: {
									r: 0.51,
									g: 0.15,
									b: 0.33,
									a: 1
								}
							},
							{
								position: 0.46,
								color: {
									r: 0.21,
									g: 0.12,
									b: 0.46,
									a: 1
								}
							},
							{
								position: 0.61,
								color: {
									r: 0.1664459,
									g: 0.8161058,
									b: 0.5678281,
									a: 1
								}
							},
							{
								position: 0.76,
								color: {
									r: 0.1059708,
									g: 0.8830566,
									b: 0.7859209,
									a: 1
								}
							},
							{
								position: 0.9,
								color: {
									r: 0.79,
									g: 0.61,
									b: 0.21,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.34,
									g: 0.12,
									b: 0.055,
									a: 1
								}
							}
						]
					},
					angle: -29,
					highlightSharpness: 0.32,
					baseColor: {
						r: 0.0839093,
						g: 0.0839093,
						b: 0.0839093,
						a: 1
					},
					highlightBrightness: 1.4499999,
					bandWidth: 0.62,
					sheenPosition: {
						x: 54.5862541,
						y: 34.6472282
					},
					saturation: 1.05,
					bandScale: 1.54,
					patternSeed: 100,
					grainSize: 0.55,
					distortion: 0.94,
					sheenIntensity: 0.9899999,
					bandSoftness: 0.66,
					grainAmount: 0.43
				}
			}
		]
	},
	// Pocket Worlds
	'not-jam-two': { kind: 'figma', image: artwork('not-jam-two'), fallbackMotion: 'flow' },
	// Quiet Geometry
	'open-goldberg-variations': {
		kind: 'figma',
		image: artwork('open-goldberg-variations'),
		fallbackMotion: 'flow',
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
									r: 0.9098039,
									g: 0.9254902,
									b: 0.9568627,
									a: 1
								}
							},
							{
								position: 0.4,
								color: {
									r: 0.6235294,
									g: 0.6980392,
									b: 0.8196079,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.4117647,
									g: 0.4627451,
									b: 0.6352941,
									a: 1
								}
							}
						]
					},
					gradientBalance: -0.24,
					material: 0,
					morphSpeed: 3.74,
					detail: 3,
					twist: 0.64,
					zoom: 82,
					gradientMethod: 0,
					warp: 0.2,
					rotationSpeed: 12
				}
			}
		]
	},
	// Saltwater Daydreams
	'public-domain-lo-fi-2': {
		kind: 'figma',
		image: artwork('public-domain-lo-fi-2'),
		fallbackMotion: 'drift'
	},
	// Scenes from Somewhere
	'bartmann-public-domain-one': {
		kind: 'figma',
		image: artwork('bartmann-public-domain-one'),
		fallbackMotion: 'shimmer',
		fills: [
			{
				shader: 'oil-slick',
				premultiplied: true,
				properties: {
					rainbow: {
						stops: [
							{
								position: 0,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							},
							{
								position: 0.16,
								color: {
									r: 1,
									g: 1,
									b: 1,
									a: 1
								}
							},
							{
								position: 0.31,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							},
							{
								position: 0.46,
								color: {
									r: 1,
									g: 1,
									b: 1,
									a: 1
								}
							},
							{
								position: 0.61,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							},
							{
								position: 0.76,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							},
							{
								position: 0.9,
								color: {
									r: 1,
									g: 1,
									b: 1,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0,
									g: 0,
									b: 0,
									a: 1
								}
							}
						]
					},
					angle: -40,
					highlightSharpness: 1,
					baseColor: {
						r: 0.037,
						g: 0.033,
						b: 0.031,
						a: 1
					},
					highlightBrightness: 0.72,
					bandWidth: 0.8,
					sheenPosition: {
						x: 28.0344143,
						y: 61.6561356
					},
					saturation: 1.5,
					bandScale: 1.1999999,
					patternSeed: 8,
					grainSize: 0.75,
					distortion: 0,
					sheenIntensity: 1.1,
					bandSoftness: 0.7,
					grainAmount: 0.43
				},
				motion: {
					property: 'angle',
					amplitude: 28,
					periodMs: 11000
				}
			}
		]
	},
	// Side Streets
	'john-bartmann-moody-beats': {
		kind: 'figma',
		image: artwork('john-bartmann-moody-beats'),
		fallbackMotion: 'ripple',
		fills: [
			{
				shader: 'water-caustic',
				premultiplied: true,
				properties: {
					center: {
						x: 35,
						y: 60
					},
					scale: 0.88,
					playhead: 0,
					highlightColor: {
						r: 0.7882353,
						g: 0.9137255,
						b: 0.9607843,
						a: 1
					},
					waterColor: {
						r: 0.2059608,
						g: 0.3122353,
						b: 0.448549,
						a: 1
					},
					intensity: 0.71
				},
				motion: {
					property: 'playhead',
					amplitude: 11,
					periodMs: 8500
				}
			}
		]
	},
	// Soft Focus
	'lofi-ambient-songs': { kind: 'image', image: artwork('lofi-ambient-songs') },
	// Soft Reset
	'not-jam-one': {
		kind: 'figma',
		image: artwork('not-jam-one'),
		fallbackMotion: 'ripple',
		fills: [
			{
				shader: 'water-caustic',
				premultiplied: true,
				properties: {
					center: {
						x: 50,
						y: 50
					},
					scale: 5,
					playhead: 0,
					highlightColor: {
						r: 0.3234234,
						g: 0.337148,
						b: 0.3405574,
						a: 1
					},
					waterColor: {
						r: 1,
						g: 1,
						b: 1,
						a: 1
					},
					intensity: 0.43
				},
				motion: {
					property: 'playhead',
					amplitude: 11,
					periodMs: 8500
				}
			}
		]
	},
	// Solar Arcade
	'shine-burst': { kind: 'figma', image: artwork('shine-burst'), fallbackMotion: 'shimmer' },
	// Sunday Morning
	'tad-lofi-compilation': {
		kind: 'figma',
		image: artwork('tad-lofi-compilation'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 3.3,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 1,
									g: 0.9411765,
									b: 0.6941177,
									a: 1
								}
							},
							{
								position: 0.48,
								color: {
									r: 0.8588235,
									g: 0.6627451,
									b: 0.5294118,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.7764706,
									g: 0.5450981,
									b: 0.6627451,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0,
					material: 0,
					morphSpeed: 3.74,
					detail: 1.65,
					twist: 0.94,
					zoom: 40,
					gradientMethod: 0,
					warp: 0.64,
					rotationSpeed: 12
				}
			}
		]
	},
	// Sunday Overdrive
	'zane-new-peach-radio': {
		kind: 'figma',
		image: artwork('zane-new-peach-radio'),
		fallbackMotion: 'drift'
	},
	// Sunset Circuit
	'half-of-me': { kind: 'figma', image: artwork('half-of-me'), fallbackMotion: 'shimmer' },
	// Sunshine on Concrete
	'bartmann-happy-trappy': { kind: 'image', image: artwork('bartmann-happy-trappy') },
	// Tail Lights
	'we-drove-all-night': {
		kind: 'figma',
		image: artwork('we-drove-all-night'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 3.3,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.945098,
									g: 0.5019608,
									b: 0.3372549,
									a: 1
								}
							},
							{
								position: 0.48,
								color: {
									r: 0.6509804,
									g: 0.6784314,
									b: 0.5215687,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.2078431,
									g: 0.2117647,
									b: 0.3215686,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0,
					material: 0,
					morphSpeed: 3.74,
					detail: 3,
					twist: 0.64,
					zoom: 54,
					gradientMethod: 0,
					warp: 0.64,
					rotationSpeed: 12
				}
			}
		]
	},
	// Velvet Static
	'iamoneabe-lofi-selections': {
		kind: 'figma',
		image: artwork('iamoneabe-lofi-selections'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 4.4000001,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.9215686,
									g: 0.7333333,
									b: 0.8313726,
									a: 1
								}
							},
							{
								position: 0.56,
								color: {
									r: 0.6941177,
									g: 0.6039216,
									b: 0.7215686,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.2117647,
									g: 0.1411765,
									b: 0.3137255,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0.24,
					material: 0,
					morphSpeed: 3.74,
					detail: 2.55,
					twist: 0.34,
					zoom: 68,
					gradientMethod: 0,
					warp: 1.08,
					rotationSpeed: 12
				}
			}
		]
	},
	// Voltage Rush
	'neon-collapse-vol-1': {
		kind: 'figma',
		image: artwork('neon-collapse-vol-1'),
		fallbackMotion: 'flow',
		fills: [
			{
				shader: 'moving-gradient',
				premultiplied: true,
				properties: {
					intensity: 4.4000001,
					gradient: {
						stops: [
							{
								position: 0,
								color: {
									r: 0.4509804,
									g: 0.9019608,
									b: 1,
									a: 1
								}
							},
							{
								position: 0.56,
								color: {
									r: 0.6392157,
									g: 0.6039216,
									b: 0.7921569,
									a: 1
								}
							},
							{
								position: 1,
								color: {
									r: 0.9803922,
									g: 0.2235294,
									b: 0.4196078,
									a: 1
								}
							}
						]
					},
					gradientBalance: 0.24,
					material: 0,
					morphSpeed: 3.74,
					detail: 1.2,
					twist: 0.04,
					zoom: 82,
					gradientMethod: 0,
					warp: 1.08,
					rotationSpeed: 12
				}
			}
		]
	},
	// Warm Windows
	'lofi-ftw': { kind: 'figma', image: artwork('lofi-ftw'), fallbackMotion: 'shimmer' },
	// Weightless
	'space-sleep-meditation': {
		kind: 'figma',
		image: artwork('space-sleep-meditation'),
		fallbackMotion: 'flow'
	}
};
