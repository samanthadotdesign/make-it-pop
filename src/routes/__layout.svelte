<script>
	import '../styles/global-output.css';
	import { setContext } from 'svelte';
	import { writable } from 'svelte/store';
	import { browser } from '$app/env';
	import { base } from '$app/paths';
	import { page } from '$app/stores';
	import Nav from '../components/Nav.svelte';
	import { listeningSessionContext } from '@utils/listeningAudio.js';
	import { shelfRecords } from '@utils/shelfCatalog.js';

	const listening = writable(null);
	setContext(listeningSessionContext, listening);
	let roomRecord;
	let roomModule;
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
	$: if (browser && deckRecord && !roomModule) loadRoom();

	function loadRoom() {
		roomModule = import('@components/Playlist/ListeningRoom.svelte');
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
				<button type="button" on:click={loadRoom}>Try again</button>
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
