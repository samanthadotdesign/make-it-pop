<script>
	import '../styles/global-output.css';
	import { setContext } from 'svelte';
	import { writable } from 'svelte/store';
	import { browser } from '$app/env';
	import { base } from '$app/paths';
	import { page } from '$app/stores';
	import Nav from '../components/Nav.svelte';
	import { listeningSessionContext } from '@utils/listeningAudio.js';
	import { loadListeningRoom } from '@utils/loadListeningRoom.js';
	import { listeningRoomRetryURL, updatedListeningRoomURL } from '@utils/pagesRelease.js';
	import { shelfRecords } from '@utils/shelfCatalog.js';

	const listening = writable(null);
	setContext(listeningSessionContext, listening);
	let roomRecord;
	let roomModule;
	let failedRoomURL;
	let prefersVisualizer = true;

	$: pathname = $page.url.pathname.slice(base.length) || '/';
	$: deckRecord = pathname.startsWith('/listen/')
		? shelfRecords.find(({ id }) => id === $page.params.id)
		: undefined;
	$: {
		if (deckRecord) roomRecord = deckRecord;
		else if (pathname !== '/') {
			roomRecord = undefined;
			prefersVisualizer = true;
			$listening = null;
		}
	}
	$: autoplay = !!deckRecord && $page.url.searchParams.get('play') === '1';
	$: returnToSession = !!deckRecord && $page.url.searchParams.get('return') === '1';
	$: if (
		browser &&
		deckRecord &&
		(!roomModule || (failedRoomURL && failedRoomURL !== $page.url.href))
	) {
		loadRoom($page.url.href);
	}

	function loadRoom(href) {
		failedRoomURL = undefined;
		const request = loadListeningRoom();
		roomModule = request;
		request.catch(async () => {
			if (roomModule !== request) return;
			failedRoomURL = href;
			const stillWaiting = () => roomModule === request && $page.url.href === href && !$listening;
			if (!stillWaiting()) return;
			const updated = await updatedListeningRoomURL(base, href);
			if (updated && stillWaiting()) window.location.replace(updated);
		});
	}

	function retryRoom() {
		window.location.replace(listeningRoomRetryURL(window.location.href));
	}
</script>

<Nav
	sessionRecord={$listening?.record}
	visualizerActive={!!deckRecord?.treatment && prefersVisualizer}
/>
<slot />
{#if roomRecord && roomModule}
	<div hidden={!deckRecord}>
		{#await roomModule}
			<div class="room-loading" role="status">Loading record…</div>
		{:then module}
			<svelte:component
				this={module.default}
				initialRecord={roomRecord}
				visible={!!deckRecord}
				{autoplay}
				{returnToSession}
				bind:prefersVisualizer
				bind:nowPlaying={$listening}
			/>
		{:catch}
			<div class="room-loading" role="status">
				<p>The listening room couldn’t load.</p>
				<button type="button" on:click={retryRoom}>Try again</button>
			</div>
		{/await}
	</div>
{/if}

<style>
	.room-loading {
		display: grid;
		place-content: center;
		gap: 0.75rem;
		min-height: 100dvh;
		padding: 1rem;
		text-align: center;
	}
</style>
