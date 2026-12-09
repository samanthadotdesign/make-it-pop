export const releaseMetaName = 'make-it-pop-release';
export const releasePath = '_app/make-it-pop-release.json';

const retryParameter = 'mp-release';
const isVersion = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export function listeningRoomRetryURL(href, attempt = `retry-${Date.now()}`) {
	const url = new URL(href);
	url.searchParams.set(retryParameter, attempt);
	return url.href;
}

export async function updatedListeningRoomURL(base, href) {
	const current = document.querySelector(`meta[name="${releaseMetaName}"]`)?.content;
	if (!isVersion(current)) return;

	try {
		const response = await fetch(`${base}/${releasePath}`, { cache: 'no-store' });
		if (!response.ok) return;
		const { version } = await response.json();
		if (!isVersion(version) || version === current) return;
		if (new URL(href).searchParams.get(retryParameter) === version) return;
		return listeningRoomRetryURL(href, version);
	} catch {
		// Keep the retry button available when the network or release check fails.
	}
}
