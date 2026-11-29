// Shader settings for the 40 album variants (005–044) in Figma's Vinyl component.
function rgba(color) {
	const [r, g, b] =
		typeof color === 'string'
			? color
					.slice(1)
					.match(/../g)
					.map((channel) => parseInt(channel, 16) / 255)
			: color;
	return { r, g, b, a: 1 };
}

function hex(color) {
	return (
		'#' +
		[color.r, color.g, color.b]
			.map((channel) =>
				Math.round(channel * 255)
					.toString(16)
					.padStart(2, '0')
			)
			.join('')
	);
}

function moving(gradient, settings) {
	const stops = gradient.map(([position, color]) => ({ position, color: rgba(color) }));
	const [light, base, accent] = stops.map(({ color }) => hex(color));
	return {
		kind: 'moving',
		color: base,
		swatches: { light, accent },
		properties: {
			material: 0,
			morphSpeed: 3.74,
			gradientMethod: 0,
			rotationSpeed: 12,
			gradient: { stops },
			...settings
		}
	};
}

function galaxy(start, end, nebula, settings) {
	const gradientStart = rgba(start);
	const gradientEnd = rgba(end);
	const nebulaColor = rgba(nebula);
	return {
		kind: 'galaxy',
		color: hex(gradientStart),
		swatches: { light: hex(nebulaColor), accent: hex(gradientStart) },
		properties: { gradientStart, gradientEnd, nebulaColor, movementSpeed: 1, ...settings }
	};
}

function water(base, highlight, settings) {
	const waterColor = rgba(base);
	const highlightColor = rgba(highlight);
	return {
		kind: 'water',
		color: hex(waterColor),
		swatches: { light: hex(highlightColor), accent: hex(highlightColor) },
		properties: { waterColor, highlightColor, playhead: 0, ...settings }
	};
}

export const vinylTreatments = {
	'7tuJKZre2zfUdz0ERsqR1L': moving(
		[
			[0, '#fff0b1'],
			[0.4, '#a39aca'],
			[1, '#fb51ba']
		],
		{ intensity: 2.2, gradientBalance: -0.24, detail: 1.2, twist: 0.04, zoom: 40, warp: 0.2 }
	),
	'public-domain-lo-fi-2': galaxy(
		[0.16392156, 0.2901961, 0.39411765],
		[0.011294117, 0.02917647, 0.071686275],
		[0.5091765, 0.8294902, 0.7237647],
		{ galaxyRotation: 0.37, starDensity: 0.44, starSize: 0.32 }
	),
	'to-chill-and-stay-awake': water([0.48603922, 0.2952157, 0.44384313], '#ffe8b5', {
		center: { x: 55, y: 60 },
		scale: 1.11,
		intensity: 0.59
	}),
	'lofi-ftw': moving(
		[
			[0, '#fff1c6'],
			[0.52, '#d7b18e'],
			[1, '#844443']
		],
		{ intensity: 3.85, gradientBalance: 0.12, detail: 2.55, twist: 0.94, zoom: 82, warp: 0.86 }
	),
	'space-sleep-meditation': galaxy(
		[0.1254902, 0.21058823, 0.36235294],
		[0.009411764, 0.019764706, 0.0627451],
		[0.71945095, 0.8100392, 0.9512941],
		{ galaxyRotation: 1.48, starDensity: 0.86, starSize: 0.2 }
	),
	'minimal-ambient-bounce': galaxy(
		[0.08235294, 0.22352941, 0.27764705],
		[0.004235294, 0.020705882, 0.05192157],
		[0.29686275, 0.856, 0.7552157],
		{ galaxyRotation: 1.85, starDensity: 0.3, starSize: 0.32 }
	),
	'lofi-ambient-songs': water([0.2887059, 0.40392157, 0.3555294], '#f3f1cf', {
		center: { x: 55, y: 40 },
		scale: 2.03,
		intensity: 0.47
	}),
	'tad-lofi-compilation': moving(
		[
			[0, '#fff0b1'],
			[0.48, '#dba987'],
			[1, '#c68ba9']
		],
		{ intensity: 3.3, gradientBalance: 0, detail: 1.65, twist: 0.94, zoom: 40, warp: 0.64 }
	),
	'john-bartmann-moody-beats': water([0.20596078, 0.3122353, 0.44854903], '#c9e9f5', {
		center: { x: 35, y: 60 },
		scale: 0.88,
		intensity: 0.71
	}),
	'iamoneabe-lofi-selections': moving(
		[
			[0, '#ebbbd4'],
			[0.56, '#b19ab8'],
			[1, '#362450']
		],
		{ intensity: 4.4, gradientBalance: 0.24, detail: 2.55, twist: 0.34, zoom: 68, warp: 1.08 }
	),
	'open-goldberg-variations': moving(
		[
			[0, '#e8ecf4'],
			[0.4, '#9fb2d1'],
			[1, '#6976a2']
		],
		{ intensity: 2.2, gradientBalance: -0.24, detail: 3, twist: 0.64, zoom: 82, warp: 0.2 }
	),
	'eldorado-beats-2019': moving(
		[
			[0, '#efad72'],
			[0.44, '#b59da8'],
			[1, '#723842']
		],
		{ intensity: 2.75, gradientBalance: -0.12, detail: 3.45, twist: 0.94, zoom: 96, warp: 0.42 }
	),
	'after-dark': moving(
		[
			[0, '#ffd28a'],
			[0.48, '#91a5bf'],
			[1, '#493563']
		],
		{ intensity: 3.3, gradientBalance: 0, detail: 1.2, twist: 0.04, zoom: 110, warp: 0.64 }
	),
	'phonk-aura-farming': moving(
		[
			[0, '#e6f3ff'],
			[0.52, '#c5a58c'],
			[1, '#3c4c68']
		],
		{ intensity: 3.85, gradientBalance: 0.12, detail: 1.65, twist: 0.34, zoom: 124, warp: 0.86 }
	),
	'beats-from-the-crypt': galaxy(
		[0.16392156, 0.18784314, 0.22509804],
		[0.013176471, 0.016, 0.047215685],
		[0.5963137, 0.7363137, 0.3832941],
		{ galaxyRotation: 5.18, starDensity: 0.86, starSize: 0.44 }
	),
	bassic: water([0.29764706, 0.28047058, 0.5002353], '#d8a9ee', {
		center: { x: 65, y: 40 },
		scale: 0.88,
		intensity: 0.35
	}),
	'straight-to-vhs': galaxy(
		[0.12039216, 0.13803922, 0.2945098],
		[0.007529412, 0.010352941, 0.052862745],
		[0.93505883, 0.36917648, 0.7407059],
		{ galaxyRotation: 5.92, starDensity: 0.44, starSize: 0.2 }
	),
	'orphaned-media': moving(
		[
			[0, '#e8d6a1'],
			[0.48, '#b6a17f'],
			[1, '#705547']
		],
		{ intensity: 3.3, gradientBalance: 0, detail: 3.45, twist: 0.34, zoom: 82, warp: 0.64 }
	),
	'bartmann-happy-trappy': moving(
		[
			[0, '#fff292'],
			[0.52, '#92b6b2'],
			[1, '#ef9b6d']
		],
		{ intensity: 3.85, gradientBalance: 0.12, detail: 1.2, twist: 0.64, zoom: 96, warp: 0.86 }
	),
	'zane-new-peach-radio': moving(
		[
			[0, '#ffb589'],
			[0.56, '#b59da8'],
			[1, '#704f93']
		],
		{ intensity: 4.4, gradientBalance: 0.24, detail: 1.65, twist: 0.94, zoom: 110, warp: 1.08 }
	),
	'waves-of-nostalgia-2': galaxy(
		[0.19098039, 0.16, 0.37137255],
		[0.017882353, 0.012705882, 0.063686274],
		[0.87090194, 0.44768628, 0.8422745],
		{ galaxyRotation: 7.4, starDensity: 0.3, starSize: 0.2 }
	),
	'power-pop': moving(
		[
			[0, '#ffe268'],
			[0.44, '#c5a58c'],
			[1, '#eb4e9b']
		],
		{ intensity: 2.75, gradientBalance: -0.12, detail: 2.55, twist: 0.34, zoom: 40, warp: 0.42 }
	),
	'we-drove-all-night': moving(
		[
			[0, '#f18056'],
			[0.48, '#a6ad85'],
			[1, '#353652']
		],
		{ intensity: 3.3, gradientBalance: 0, detail: 3, twist: 0.64, zoom: 54, warp: 0.64 }
	),
	'post-morphose': water([0.19152941, 0.3705098, 0.4552157], '#a8ffd1', {
		center: { x: 65, y: 60 },
		scale: 1.11,
		intensity: 0.71
	}),
	'neon-collapse-vol-1': moving(
		[
			[0, '#73e6ff'],
			[0.56, '#a39aca'],
			[1, '#fa396b']
		],
		{ intensity: 4.4, gradientBalance: 0.24, detail: 1.2, twist: 0.04, zoom: 82, warp: 1.08 }
	),
	'astrolabe-vol-1': galaxy(
		[0.24078432, 0.18313725, 0.27215686],
		[0.022588234, 0.016, 0.05380392],
		[0.9484706, 0.7825098, 0.53984314],
		{ galaxyRotation: 9.25, starDensity: 0.3, starSize: 0.32 }
	),
	'the-flood': water([0.17380393, 0.3825098, 0.5083137], '#e9a4ef', {
		center: { x: 55, y: 60 },
		scale: 1.8,
		intensity: 0.47
	}),
	'half-of-me': moving(
		[
			[0, '#ffcd86'],
			[0.48, '#b59da8'],
			[1, '#674483']
		],
		{ intensity: 3.3, gradientBalance: 0, detail: 2.55, twist: 0.94, zoom: 124, warp: 0.64 }
	),
	'dancing-in-the-closet': moving(
		[
			[0, '#a0d6ff'],
			[0.52, '#91a5bf'],
			[1, '#e44dcd']
		],
		{ intensity: 3.85, gradientBalance: 0.12, detail: 3, twist: 0.04, zoom: 40, warp: 0.86 }
	),
	'shine-burst': moving(
		[
			[0, '#fff386'],
			[0.56, '#c5a58c'],
			[1, '#ff714b']
		],
		{ intensity: 4.4, gradientBalance: 0.24, detail: 3.45, twist: 0.34, zoom: 54, warp: 1.08 }
	),
	'the-society-of-the-spectral': galaxy(
		[0.14980392, 0.21254902, 0.21803921],
		[0.011294117, 0.019294119, 0.04627451],
		[0.64133334, 0.9067451, 0.6952157],
		{ galaxyRotation: 11.1, starDensity: 0.3, starSize: 0.44 }
	),
	'summer-aesthetics-2020': moving(
		[
			[0, '#ffd59d'],
			[0.44, '#a2a5cb'],
			[1, '#e878a2']
		],
		{ intensity: 2.75, gradientBalance: -0.12, detail: 1.65, twist: 0.94, zoom: 82, warp: 0.42 }
	),
	'ehlers-cyberpunk-one': galaxy(
		[0.18392158, 0.123921566, 0.25568628],
		[0.016, 0.008470588, 0.047686275],
		[0.912549, 0.343451, 0.596],
		{ galaxyRotation: 11.84, starDensity: 0.58, starSize: 0.2 }
	),
	'ehlers-cyberpunk-two': water([0.25709805, 0.35803923, 0.30188236], '#d9ec87', {
		center: { x: 45, y: 40 },
		scale: 1.8,
		intensity: 0.71
	}),
	'bartmann-robot-space-rock': water([0.21560784, 0.3567843, 0.47615686], '#8ef5e6', {
		center: { x: 55, y: 50 },
		scale: 2.03,
		intensity: 0.83
	}),
	'bartmann-making-soundtracks': moving(
		[
			[0, '#eeb94d'],
			[0.4, '#b59da8'],
			[1, '#b6466f']
		],
		{ intensity: 2.2, gradientBalance: -0.24, detail: 3.45, twist: 0.94, zoom: 40, warp: 0.2 }
	),
	'bartmann-public-domain-one': moving(
		[
			[0, '#f0dbc3'],
			[0.44, '#91a5bf'],
			[1, '#6b829b']
		],
		{ intensity: 2.75, gradientBalance: -0.12, detail: 1.2, twist: 0.04, zoom: 54, warp: 0.42 }
	),
	'abstraction-loop-selections': moving(
		[
			[0, '#f2b5cf'],
			[0.48, '#c5a58c'],
			[1, '#8e91ea']
		],
		{ intensity: 3.3, gradientBalance: 0, detail: 1.65, twist: 0.34, zoom: 68, warp: 0.64 }
	),
	'not-jam-one': water([0.35192156, 0.45654902, 0.35435295], '#e6f3c4', {
		center: { x: 55, y: 60 },
		scale: 1.34,
		intensity: 0.71
	}),
	'not-jam-two': galaxy(
		[0.1835294, 0.18117647, 0.33019608],
		[0.016, 0.015529412, 0.05756863],
		[0.6063529, 0.7499608, 0.9632941],
		{ galaxyRotation: 14.43, starDensity: 0.86, starSize: 0.56 }
	)
};
