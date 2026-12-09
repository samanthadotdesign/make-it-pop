let room;

export function loadListeningRoom() {
	room ??= import('@components/Playlist/ListeningRoom.svelte').catch((error) => {
		room = undefined;
		throw error;
	});
	return room;
}

export function warmListeningRoom() {
	loadListeningRoom().catch(() => {});
}
