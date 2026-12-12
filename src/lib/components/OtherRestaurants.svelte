<script lang="ts">
	import type { OtherRestaurant } from '#lib/types.js';

	interface Props {
		restaurants: OtherRestaurant[];
		isOpen: boolean;
		onToggle: (open: boolean, userInitiated: boolean) => void;
	}

	let { restaurants, isOpen, onToggle }: Props = $props();
	let userInitiatedToggle = false;
</script>

{#if restaurants.length > 0}
	<details
		open={isOpen}
		ontoggle={(event) => {
			const userInitiated = userInitiatedToggle;
			userInitiatedToggle = false;
			onToggle(event.currentTarget.open, userInitiated);
		}}
		class="restaurant-card relative min-w-0 rounded-xl border"
	>
		<summary
			onclick={() => (userInitiatedToggle = true)}
			class="restaurant-card__summary flex cursor-pointer items-center gap-2 px-3 py-2 text-base font-bold sm:text-lg"
		>
			<span class="inline">Weitere Imbisse & Restaurants</span>
		</summary>
		<div class="restaurant-card__content grid gap-1.5 p-2.5 pt-1 sm:p-3.5 sm:pt-1.5">
			<nav
				aria-label="Weitere Imbisse & Restaurants"
				class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-1.5"
			>
				{#each restaurants.toSorted( (a, b) => a.name.localeCompare(b.name) ) as restaurant (restaurant.url)}
					<a
						href={restaurant.url}
						target="_blank"
						rel="external noreferrer"
						class="ui-button grid grid-cols-[1fr_auto] items-center gap-x-2.5 gap-y-0.5 rounded-lg border px-2.5 py-2"
					>
						<span class="self-end text-sm font-medium text-white">{restaurant.name}</span>
						<i
							class="fa-solid fa-up-right-from-square row-span-2 text-xs text-[var(--color-text-muted)]"
							aria-hidden="true"
						></i>
						<span class="menu-item__description self-start text-xs">{restaurant.description}</span>
					</a>
				{/each}
			</nav>
		</div>
	</details>
{/if}
