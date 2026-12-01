export const listeningSessionContext = Symbol('listening session');

// Keep one media element across shelf navigation so browsers can retain its playback permission.
let audio;
let playbackGranted = false;
let audioContext;
let analysis;
const levels = { bass: 0, energy: 0 };

export function getListeningAudio() {
	if (!audio) {
		audio = new Audio();
		audio.preload = 'auto';
	}
	return audio;
}

export async function playListeningAudio() {
	if (analysis && audioContext.state !== 'running') prepareListeningAnalysis();
	await getListeningAudio().play();
	playbackGranted = true;
}

function connectAnalysis() {
	if (analysis || audioContext.state !== 'running') return;

	const analyser = audioContext.createAnalyser();
	analyser.fftSize = 2048;
	analyser.smoothingTimeConstant = 0.65;
	const binWidth = audioContext.sampleRate / analyser.fftSize;
	const bassStart = Math.max(1, Math.ceil(35 / binWidth));
	const bassEnd = Math.max(bassStart + 1, Math.ceil(180 / binWidth));
	const spectrum = new Uint8Array(analyser.frequencyBinCount);
	const waveform = new Uint8Array(analyser.fftSize);

	// Keep the audible output independent of the analyser and of the visualizer mode.
	const source = audioContext.createMediaElementSource(getListeningAudio());
	source.connect(audioContext.destination);
	source.connect(analyser);
	analysis = { analyser, bassStart, bassEnd, spectrum, waveform };
}

export function prepareListeningAnalysis() {
	const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
	if (!AudioContext) return;

	try {
		audioContext ??= new AudioContext();
		// Attaching to a suspended context would silence the media element.
		if (audioContext.state !== 'running') {
			audioContext
				.resume()
				.then(connectAnalysis)
				.catch(() => {});
			return;
		}
		connectAnalysis();
	} catch {
		// Playback can continue when Web Audio is unavailable.
	}
}

export function getListeningEnergy() {
	if (
		!analysis ||
		audioContext.state !== 'running' ||
		audio.paused ||
		audio.ended ||
		audio.seeking ||
		audio.readyState < audio.HAVE_FUTURE_DATA
	) {
		levels.bass = 0;
		levels.energy = 0;
		return levels;
	}

	const { analyser, bassStart, bassEnd, spectrum, waveform } = analysis;
	analyser.getByteFrequencyData(spectrum);
	let bassTotal = 0;
	for (let bin = bassStart; bin < bassEnd; bin += 1) bassTotal += spectrum[bin];
	levels.bass = bassTotal / ((bassEnd - bassStart) * 255);

	analyser.getByteTimeDomainData(waveform);
	let squareTotal = 0;
	for (const sample of waveform) {
		const amplitude = (sample - 128) / 128;
		squareTotal += amplitude * amplitude;
	}
	levels.energy = Math.min(1, Math.sqrt(squareTotal / waveform.length) * 2.5);
	return levels;
}

export function primeListeningAudio() {
	prepareListeningAnalysis();
	if (playbackGranted) return;
	const player = getListeningAudio();

	// A brief silent PCM sample claims the click gesture without starting the record early.
	player.src =
		'data:audio/wav;base64,UklGRmQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
	playListeningAudio().catch(() => {});
}
