<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';

	interface Props {
		favoriteCount: number;
		visibleRestaurantCount: number;
		totalRestaurantCount: number;
		weekNumber: number;
		dateLabel: string;
		onOpenFavorites: () => void;
		onOpenRestaurants: () => void;
		onOpenInfo: () => void;
	}

	let {
		favoriteCount,
		visibleRestaurantCount,
		totalRestaurantCount,
		weekNumber,
		dateLabel,
		onOpenFavorites,
		onOpenRestaurants,
		onOpenInfo
	}: Props = $props();

	const infoHintSeenStorageKey = 'lunch.info-hint-seen.v1';
	let infoHintPopover: HTMLDivElement;

	function dismissInfoHint() {
		infoHintPopover?.hidePopover();
		try {
			localStorage.setItem(infoHintSeenStorageKey, 'true');
		} catch {
			// The hint stays hidden for this page view because localStorage is unavailable.
		}
	}

	onMount(() => {
		try {
			if (
				localStorage.getItem(infoHintSeenStorageKey) !== 'true' &&
				typeof infoHintPopover?.showPopover === 'function'
			) {
				infoHintPopover.showPopover();
			}
		} catch {
			if (typeof infoHintPopover?.showPopover === 'function') infoHintPopover.showPopover();
		}
	});
</script>

<header
	class="page-header col-span-full grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 px-2.5 py-2.5 sm:px-4 lg:flex lg:gap-2.5"
>
	<h1
		class="order-1 col-span-2 min-w-0 text-left text-xl font-bold tracking-tight sm:text-2xl lg:grow"
	>
		<a
			href={resolve('/')}
			data-sveltekit-reload
			class="inline-flex items-center gap-2 text-inherit no-underline transition-colors hover:text-white"
			title="Zur Startseite (Aktualisieren)"
		>
			<i
				class="fa-solid fa-utensils text-base text-[var(--color-accent)] sm:text-lg"
				aria-hidden="true"
			></i>
			<span>Mittagessen</span>
		</a>
	</h1>

	<div
		class="header-meta-pill order-2 col-span-1 flex w-full max-w-44 min-w-0 items-center justify-center gap-2 justify-self-end rounded-lg px-2 py-1 text-xs tabular-nums sm:w-auto sm:max-w-none sm:gap-2.5 sm:px-3 lg:mr-1"
	>
		<div class="flex items-baseline gap-1">
			<span class="text-[var(--color-text-muted)]">KW</span>
			<span class="font-bold text-white">{weekNumber}</span>
		</div>
		<span class="h-3.5 w-px bg-white/15" aria-hidden="true"></span>
		<div class="min-w-0 truncate font-semibold text-[var(--color-text)]">
			{dateLabel}
		</div>
	</div>

	<button
		type="button"
		onclick={onOpenFavorites}
		class={[
			'ui-button header-action order-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium sm:h-10 lg:order-3 lg:w-auto',
			{ 'header-action--favorite-active': favoriteCount > 0 }
		]}
		aria-label="Lieblingsgerichte bearbeiten"
	>
		<i
			class={['fa-solid fa-heart', { 'text-[var(--color-favorite)]': favoriteCount > 0 }]}
			aria-hidden="true"
		></i>
		<span class="hidden sm:inline">Lieblingsgerichte</span>
		{#if favoriteCount > 0}
			<span
				class="rounded-full bg-[color-mix(in_srgb,var(--color-favorite)_18%,transparent)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-favorite)] tabular-nums"
			>
				{favoriteCount}
			</span>
		{/if}
	</button>

	<button
		type="button"
		onclick={onOpenRestaurants}
		class="ui-button header-action order-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium sm:h-10 lg:order-4 lg:w-auto"
		aria-label="Angezeigte Imbisse & Restaurants konfigurieren"
	>
		<i class="fa-solid fa-sliders text-[var(--color-primary-light)]" aria-hidden="true"></i>
		<span class="hidden sm:inline">Imbisse & Restaurants</span>
		<span class="text-xs text-[var(--color-text-muted)] tabular-nums">
			({visibleRestaurantCount}/{totalRestaurantCount})
		</span>
	</button>

	<div class="relative order-4 justify-self-end lg:order-5">
		<div
			bind:this={infoHintPopover}
			id="info-hint"
			popover="manual"
			class="info-hint mb-2 w-56 rounded-xl border p-4 text-left text-sm"
			role="dialog"
			aria-labelledby="info-hint-title"
		>
			<h2 id="info-hint-title" class="font-semibold text-white">Hinweise zur Seite</h2>
			<p class="mt-1 text-xs leading-relaxed text-[var(--color-text-muted)]">
				Hier findest du Hinweise zu Menüs, Favoriten und Importstatus.
			</p>
			<button
				type="button"
				class="mt-3 rounded text-left text-xs font-semibold text-[var(--color-accent)] underline decoration-dotted underline-offset-4 hover:text-white"
				popovertarget="info-hint"
				popovertargetaction="hide"
				onclick={dismissInfoHint}
			>
				Verstanden
			</button>
		</div>
		<button
			type="button"
			popovertarget="info-hint"
			popovertargetaction="hide"
			onclick={() => {
				dismissInfoHint();
				onOpenInfo();
			}}
			class="ui-button info-button-anchor inline-flex size-9 items-center justify-center rounded-lg border p-0 sm:size-10"
			aria-label="Informationen anzeigen"
			aria-controls="info-hint"
		>
			<i class="fa-solid fa-circle-info" aria-hidden="true"></i>
		</button>
	</div>
</header>
