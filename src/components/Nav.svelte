<script>
	import { base } from '$app/paths';
	import { page } from '$app/stores';
	import InlineSvg from 'svelte-inline-svg';
	import ShelfIcon from '@components/Playlist/ShelfIcon.svelte';
	import { warmListeningRoom } from '@utils/loadListeningRoom.js';
	import { activeShelfRecord } from '@utils/shelfCatalog.js';

	export let sessionRecord = undefined;
	export let visualizerActive = false;

	$: pathname = $page.url.pathname.slice(base.length) || '/';
	$: isCustomizePage = pathname.endsWith('/customize');
	$: isAlbumPage = pathname.startsWith('/albums/');
	$: isPlaylistPage = isAlbumPage || (pathname.startsWith('/playlist') && !isCustomizePage);
	$: isHomePage = pathname === '/';
	$: isListening = pathname.startsWith('/listen/');
	$: turntablePath = (sessionRecord ?? $activeShelfRecord).path;

	function warmTurntable() {
		if (turntablePath.startsWith('/listen/')) warmListeningRoom();
	}
</script>

{#if !isCustomizePage}
	<nav
		class:legacy-player={isPlaylistPage}
		class:has-shelf-session={isHomePage && !!sessionRecord}
		class:listening={isListening}
		class:visualizer-active={isListening && visualizerActive}
	>
		<a href="{base}/">make it pop</a>
		<div class="actions">
			{#if isListening}
				<a class="icon-link" href="{base}/" aria-label="Back to the record shelf">
					<ShelfIcon name="return" />
				</a>
			{:else if isPlaylistPage}
				<a class="icon-link" href="{base}/" aria-label="Back to the record shelf">
					<InlineSvg src="{base}/images/record.svg" />
				</a>
			{:else}
				<a
					class="icon-link"
					href={`${base}${turntablePath}${sessionRecord ? '?return=1' : ''}`}
					aria-label="Open turntable"
					on:pointerdown={warmTurntable}
					on:click={warmTurntable}
				>
					<ShelfIcon name="deck" />
				</a>
			{/if}
		</div>
	</nav>
{/if}

<style>
	nav {
		position: fixed;
		z-index: 3;
		inset: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 72px;
		padding-inline: 32px 22px;
		color: #151515;
		pointer-events: none;
	}

	nav > a,
	.actions {
		pointer-events: auto;
	}

	.listening:not(.visualizer-active)::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0 0 -32px;
		background: linear-gradient(to bottom, #c8c8c8 40%, #c8c8c800);
		pointer-events: none;
	}

	.legacy-player {
		color: white;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 16px;
	}

	.icon-link {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
	}

	.icon-link:hover {
		background: #15151513;
	}

	.has-shelf-session {
		display: none;
	}
</style>
