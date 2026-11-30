<script lang="ts">
	import type { Restaurant, RestaurantDay } from '#lib/types.js';
	import DailyMenuCarousel from '#lib/components/DailyMenuCarousel.svelte';

	interface Props {
		restaurant: Restaurant;
		days: RestaurantDay[];
		todayDate: string;
		formatDate: (date: string) => string;
		withoutPrices: (value: string) => string;
		matchingFavorites: (value: string) => string[];
		isStale: boolean;
		isOpen?: boolean;
		onToggle?: (slug: string, open: boolean) => void;
	}

	let {
		restaurant,
		days,
		todayDate,
		formatDate,
		withoutPrices,
		matchingFavorites,
		isStale,
		isOpen = true,
		onToggle
	}: Props = $props();
	const weeklyMenus = $derived(restaurant.menus.filter((menu) => menu.menuType === 'weekly'));
	const favoriteDishCount = $derived(
		restaurant.menus.reduce(
			(count, menu) =>
				count +
					menu.items.filter(
						(item) =>
							matchingFavorites(`${item.name} ${item.category ?? ''} ${item.description}`).length >
							0
					).length,
			0
		)
	);
</script>

<details
	open={isOpen}
	ontoggle={(event) => onToggle?.(restaurant.slug, event.currentTarget.open)}
	class="restaurant-card relative min-w-0 rounded-lg border"
>
	<summary
		class="restaurant-card__summary flex cursor-pointer items-center gap-1 px-2 py-1 pr-10 text-xl font-bold"
	>
		<h3 class="min-w-0 flex-1 truncate">{restaurant.restaurantName}</h3>
		{#if favoriteDishCount > 0}
			<span
				class="menu-compact-label menu-badge restaurant-card__favorite shrink-0"
				aria-label="{favoriteDishCount} {favoriteDishCount === 1
					? 'Lieblingsgericht'
					: 'Lieblingsgerichte'} enthalten"
				title="Lieblingsgerichte enthalten"
			>
				<i class="fa-solid fa-heart" aria-hidden="true"></i>
				<span aria-hidden="true">{favoriteDishCount}</span>
			</span>
		{/if}
		{#if isStale}
			<span class="menu-compact-label menu-badge stale-menu-badge ml-auto shrink-0">
				<i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>
				<span>Vorwoche</span>
			</span>
		{/if}
	</summary>
	<a
		href={restaurant.restaurantUrl}
		target="_blank"
		rel="external noreferrer"
		aria-label="Restaurantseite von {restaurant.restaurantName} öffnen"
		title="Restaurantseite von {restaurant.restaurantName} öffnen"
		class="ui-button restaurant-card__external-link absolute top-1 right-1 inline-flex size-8 items-center justify-center rounded border text-sm"
	>
		<i class="fa-solid fa-up-right-from-square" aria-hidden="true"></i>
	</a>
	<div class="restaurant-card__content grid gap-4 p-2 pt-0">
		<DailyMenuCarousel
			{restaurant}
			{days}
			{todayDate}
			{isStale}
			{isOpen}
			{withoutPrices}
			{matchingFavorites}
		/>

		{#each weeklyMenus as menu (menu.id)}
			<section class="grid gap-1">
				<div class="flex flex-wrap items-baseline justify-between gap-2 px-1">
					<h4 class="menu-section-title text-lg font-semibold">Wochenangebote</h4>
					<p class="menu-compact-label menu-period inline-flex items-center gap-1 self-start text-xs">
						<span class="menu-compact-label" class:stale-menu-date={isStale}>
							{formatDate(menu.validFrom)} – {formatDate(menu.validUntil)}
						</span>
					</p>
				</div>
				<div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-1.5">
					{#each menu.items as item (item.id)}
						{@const title = withoutPrices(item.code ? `${item.code} – ${item.name}` : item.name)}
						{@const category = item.category ? withoutPrices(item.category) : null}
						{@const description = withoutPrices(item.description)}
						{@const matches = matchingFavorites(
							`${item.name} ${item.category ?? ''} ${item.description}`
						)}
						<div
							class="menu-card menu-item menu-item--weekly flex flex-col rounded px-3 py-1.5"
							class:menu-item--favorite={matches.length > 0}
						>
							{#if category}<p class="menu-item__category text-sm font-semibold">{category}</p>{/if}
							<h5 class="menu-item__name font-semibold">{title}</h5>
							{#if matches.length > 0}
								<p class="menu-item__favorite inline-flex items-center gap-1 text-xs">
									<i class="fa-solid fa-heart" aria-hidden="true"></i>
									Lieblingsgericht: {matches.join(', ')}
								</p>
							{/if}
							{#if description}<p class="menu-item__description text-xs">{description}</p>{/if}
						</div>
					{/each}
				</div>
			</section>
		{/each}
	</div>
</details>
