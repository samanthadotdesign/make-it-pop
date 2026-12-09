<script context="module">
	import { shelfRecords } from '@utils/shelfCatalog.js';

	export function load({ params }) {
		const record = shelfRecords.find(({ id }) => id === params.id);
		if (!record) return { status: 404, error: 'Record not found' };
		return { props: { recordName: record.name } };
	}
</script>

<script>
	export let recordName;
</script>

<svelte:head>
	<title>{recordName} · make it pop</title>
</svelte:head>
