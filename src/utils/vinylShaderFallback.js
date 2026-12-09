const motionStyles = {
	flow: { rate: 0.8, distance: 0.055, angle: 0.09, shine: 0.12 },
	ripple: { rate: 1.4, distance: 0.022, angle: 0.035, shine: 0.19 },
	shimmer: { rate: 1.1, distance: 0.018, angle: 0.08, shine: 0.3 },
	drift: { rate: 0.48, distance: 0.042, angle: 0.14, shine: 0.12 },
	pulse: { rate: 1.1, shine: 0.24 },
	sheen: { rate: 0.92, shine: 0.34 },
	stroke: { rate: 1.15, shine: 0.65 }
};

function clipLabelStroke(context, width, height, treatment) {
	const radius = Math.min(width, height) / 2;
	const scale = radius / 80;
	const centerX = width / 2;
	const centerY = height / 2;
	const spindle = (treatment.spindleRadius ?? 5.6) * scale;

	function addCircle(r) {
		if (r <= 0) return;
		context.moveTo(centerX + r, centerY);
		context.arc(centerX, centerY, r, 0, Math.PI * 2);
	}

	context.beginPath();
	if ((treatment.strokeWidth ?? 1) > 0) {
		addCircle(radius);
		addCircle(radius - (treatment.strokeWidth ?? 1) * scale);
	}
	if (treatment.innerStrokeWidth > 0) {
		addCircle(spindle + treatment.innerStrokeWidth * scale);
		addCircle(spindle);
	}
	context.clip('evenodd');
}

export async function createVinylShaderFallback(treatment) {
	const surface = document.createElement('canvas');
	const context = surface.getContext('2d');
	let image;
	if (treatment.image) {
		try {
			image = new Image();
			image.src = treatment.image;
			await image.decode();
		} catch {
			image = null;
		}
	}
	const motion = image && motionStyles[treatment.fallbackMotion];
	const strokeOnly = treatment.fallbackMotion === 'stroke';
	const centeredPulse = treatment.fallbackMotion === 'pulse';
	const moveArtwork =
		motion &&
		!strokeOnly &&
		!centeredPulse &&
		treatment.fallbackMotion !== 'sheen' &&
		!treatment.preserveShape;
	const movingSurface = moveArtwork ? document.createElement('canvas') : null;
	const movingContext = movingSurface?.getContext('2d');

	function drawLight(target, width, height, phase, strength) {
		const centerX = centeredPulse
			? width / 2
			: width * (0.5 + 0.42 * Math.sin(strokeOnly ? phase : phase * 0.72));
		const centerY = centeredPulse
			? height / 2
			: height * (0.5 + (strokeOnly ? 0.42 : 0.34) * Math.cos(phase));
		const highlight = target.createRadialGradient(
			centerX,
			centerY,
			0,
			centerX,
			centerY,
			Math.max(width, height) * 0.47
		);
		const opacity = Math.max(0, Math.min(1, treatment.sheenStrength ?? motion.shine));
		const pulse = centeredPulse ? 0.5 - 0.5 * Math.cos(phase) : 1;
		highlight.addColorStop(0, `rgba(255, 246, 226, ${strength * opacity * pulse})`);
		highlight.addColorStop(1, 'rgba(255, 246, 226, 0)');
		target.save();
		if (strokeOnly) clipLabelStroke(target, width, height, treatment);
		target.globalCompositeOperation = 'source-atop';
		target.fillStyle = highlight;
		target.fillRect(0, 0, width, height);
		target.restore();
	}

	function drawMovingLayer(width, height, phase, strength) {
		if (movingSurface.width !== width) movingSurface.width = width;
		if (movingSurface.height !== height) movingSurface.height = height;
		movingContext.clearRect(0, 0, width, height);
		const angle = strength * motion.angle * Math.sin(phase * 0.75);
		const x = width * strength * motion.distance * Math.sin(phase);
		const y = height * strength * motion.distance * Math.sin(phase * 0.84);
		const scale = 1 + strength * motion.distance * (2.5 + Math.sin(phase * 1.2));
		movingContext.save();
		movingContext.translate(width / 2 + x, height / 2 + y);
		movingContext.rotate(angle);
		movingContext.scale(scale, scale);
		movingContext.drawImage(image, -width / 2, -height / 2, width, height);
		movingContext.restore();
		drawLight(movingContext, width, height, phase, strength);

		// Keep both the original spindle opening and the largest possible displaced
		// opening under the stationary portion of the artwork.
		const spindle =
			((treatment.spindleRadius ?? 5.6) * Math.max(width, height)) /
			(treatment.designWidth ?? 481.28);
		const maxTravel = Math.hypot(width, height) * motion.distance;
		const guard = Math.min(width, height) * 0.025 + 1;
		const protectedRadius = spindle * (1 + 3.5 * motion.distance) + maxTravel + guard;
		const feather = Math.min(width, height) * 0.055;
		const exclusion = movingContext.createRadialGradient(
			width / 2,
			height / 2,
			0,
			width / 2,
			height / 2,
			protectedRadius + feather
		);
		exclusion.addColorStop(0, '#000');
		exclusion.addColorStop(protectedRadius / (protectedRadius + feather), '#000');
		exclusion.addColorStop(1, 'rgba(0, 0, 0, 0)');
		movingContext.save();
		movingContext.globalCompositeOperation = 'destination-out';
		movingContext.fillStyle = exclusion;
		movingContext.fillRect(0, 0, width, height);
		movingContext.restore();

		// The transformed layer may only color pixels in the original silhouette.
		context.save();
		context.beginPath();
		context.rect(0, 0, width, height);
		context.moveTo(width / 2 + protectedRadius, height / 2);
		context.arc(width / 2, height / 2, protectedRadius, 0, Math.PI * 2);
		context.clip('evenodd');
		context.globalCompositeOperation = 'source-atop';
		context.globalAlpha = 0.85;
		context.drawImage(movingSurface, 0, 0);
		context.restore();
	}

	function draw(width, height, time) {
		if (surface.width !== width) surface.width = width;
		if (surface.height !== height) surface.height = height;
		context.clearRect(0, 0, width, height);
		if (!image) {
			context.fillStyle = treatment.color;
			context.fillRect(0, 0, width, height);
			return;
		}
		context.drawImage(image, 0, 0, width, height);
		if (!motion || !time) return;

		const phase = (time / 1000) * motion.rate;
		const strength = Math.min(1, time / 500);
		if (movingContext) drawMovingLayer(width, height, phase, strength);
		else drawLight(context, width, height, phase, strength);
	}

	return { surface, draw, animated: Boolean(motion), name: 'figma-artwork-fallback' };
}
