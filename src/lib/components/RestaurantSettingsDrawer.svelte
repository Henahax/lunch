<script lang="ts">
	import type { Restaurant } from '#lib/types.js';

	interface Props {
		dialog?: HTMLDialogElement | null;
		orderedRestaurants: Restaurant[];
		hiddenRestaurantIds: string[];
		onToggleRestaurant: (id: string, visible: boolean) => void;
		onMoveRestaurant: (sourceSlug: string, targetSlug: string) => void;
		onMoveRestaurantBy: (slug: string, offset: number) => void;
	}

	let {
		dialog = $bindable(null),
		orderedRestaurants,
		hiddenRestaurantIds,
		onToggleRestaurant,
		onMoveRestaurant,
		onMoveRestaurantBy
	}: Props = $props();
	let draggingRestaurantSlug = $state<string | null>(null);

	function closeOnBackdrop(event: MouseEvent) {
		if (event.target === event.currentTarget) dialog?.close();
	}

	function startRestaurantDrag(event: DragEvent, slug: string) {
		draggingRestaurantSlug = slug;
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData('text/plain', slug);
		}
	}

	function dropRestaurant(event: DragEvent, targetSlug: string) {
		event.preventDefault();
		const sourceSlug = event.dataTransfer?.getData('text/plain') || draggingRestaurantSlug;
		if (sourceSlug) onMoveRestaurant(sourceSlug, targetSlug);
		draggingRestaurantSlug = null;
	}
</script>

<dialog
	bind:this={dialog}
	onclick={closeOnBackdrop}
	aria-labelledby="restaurants-title"
	class="drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-full max-w-md border-0 p-0"
>
	<div class="drawer-panel flex h-full flex-col border-0 sm:border-r">
		<header class="drawer-header flex items-start justify-between gap-4 border-b p-5">
			<div>
				<h2 id="restaurants-title" class="text-xl font-bold text-white sm:text-2xl">
					Angezeigte Imbisse & Restaurants
				</h2>
				<p class="mt-1.5 text-sm text-[var(--color-text-muted)]">
					Zum Sortieren ziehen oder Pfeile nutzen. Häkchen zeigt oder verbirgt Restaurants.
				</p>
			</div>
			<button
				type="button"
				onclick={() => dialog?.close()}
				aria-label="Drawer schließen"
				class="ui-button inline-flex size-9 shrink-0 items-center justify-center rounded-lg border"
			>
				<i class="fa-solid fa-xmark" aria-hidden="true"></i>
			</button>
		</header>
		<div class="grid content-start gap-3 overflow-y-auto p-5">
			<ol class="grid gap-2" aria-label="Restaurantreihenfolge">
				{#each orderedRestaurants as restaurant, index (restaurant.id)}
					<li
						draggable="true"
						ondragstart={(event) => startRestaurantDrag(event, restaurant.slug)}
						ondragover={(event) => event.preventDefault()}
						ondrop={(event) => dropRestaurant(event, restaurant.slug)}
						ondragend={() => (draggingRestaurantSlug = null)}
						class="restaurant-sort-row flex items-center gap-2 rounded-lg border px-3 py-2.5"
					>
						<i
							class="fa-solid fa-grip-vertical cursor-grab px-1 text-[var(--color-text-muted)]"
							aria-hidden="true"
						></i>
						<label class="flex min-w-0 grow items-center gap-3 text-sm font-medium text-white">
							<input
								type="checkbox"
								checked={!hiddenRestaurantIds.includes(restaurant.id)}
								onchange={(event) => onToggleRestaurant(restaurant.id, event.currentTarget.checked)}
							/>
							<span class="truncate">{restaurant.restaurantName}</span>
						</label>
						<button
							type="button"
							onclick={() => onMoveRestaurantBy(restaurant.slug, -1)}
							aria-label="{restaurant.restaurantName} nach oben verschieben"
							disabled={index === 0}
							class="ui-button inline-flex size-8 items-center justify-center rounded-lg border text-xs disabled:cursor-not-allowed disabled:opacity-35"
						>
							<i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
						</button>
						<button
							type="button"
							onclick={() => onMoveRestaurantBy(restaurant.slug, 1)}
							aria-label="{restaurant.restaurantName} nach unten verschieben"
							disabled={index === orderedRestaurants.length - 1}
							class="ui-button inline-flex size-8 items-center justify-center rounded-lg border text-xs disabled:cursor-not-allowed disabled:opacity-35"
						>
							<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
						</button>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</dialog>
