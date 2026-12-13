<script lang="ts">
	import { onMount } from 'svelte';
	import type { Restaurant, RestaurantDay } from '#lib/types.js';

	interface Props {
		restaurant: Restaurant;
		days: RestaurantDay[];
		todayDate: string;
		isStale: boolean;
		isOpen: boolean;
		withoutPrices: (value: string) => string;
		matchingFavorites: (value: string) => string[];
	}

	let { restaurant, days, todayDate, isStale, isOpen, withoutPrices, matchingFavorites }: Props =
		$props();
	const dailyMenus = $derived(restaurant.menus.filter((menu) => menu.menuType === 'daily'));
	const hasCurrentDay = $derived(!isStale && days.some((day) => day.date === todayDate));
	let dailyCarousel = $state<HTMLDivElement | null>(null);
	let canScrollBackward = $state(false);
	let canScrollForward = $state(false);

	function updateScrollButtons() {
		if (!dailyCarousel) return;
		const maxScrollLeft = dailyCarousel.scrollWidth - dailyCarousel.clientWidth;
		canScrollBackward = dailyCarousel.scrollLeft > 1;
		canScrollForward = maxScrollLeft - dailyCarousel.scrollLeft > 1;
	}

	function scrollToToday() {
		if (!dailyCarousel) return;
		const today = dailyCarousel.querySelector<HTMLElement>('.menu-day--today');
		if (!today) return;

		const containerRect = dailyCarousel.getBoundingClientRect();
		const todayRect = today.getBoundingClientRect();
		const centeredScrollLeft =
			dailyCarousel.scrollLeft +
			todayRect.left -
			containerRect.left -
			(dailyCarousel.clientWidth - today.clientWidth) / 2;
		const maxScrollLeft = dailyCarousel.scrollWidth - dailyCarousel.clientWidth;
		dailyCarousel.scrollLeft = Math.max(0, Math.min(centeredScrollLeft, maxScrollLeft));
		updateScrollButtons();
	}

	function scrollDays(direction: -1 | 1) {
		if (!dailyCarousel) return;
		dailyCarousel.scrollBy({
			left: direction * dailyCarousel.clientWidth * 0.9,
			behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
		});
	}

	onMount(() => {
		if (!dailyCarousel) return;
		const observer = new ResizeObserver(updateScrollButtons);
		observer.observe(dailyCarousel);
		updateScrollButtons();
		return () => observer.disconnect();
	});

	$effect(() => {
		if (isOpen && hasCurrentDay && dailyCarousel) {
			requestAnimationFrame(scrollToToday);
		}
	});
</script>

{#if dailyMenus.length > 0}
	<section class="grid gap-1.5">
		<div class="flex items-center gap-2 px-0.5">
			<h3 class="menu-section-title text-sm font-semibold sm:text-base">Tagesgerichte</h3>
			{#if isStale}<span class="stale-menu-age">Vorwoche</span>{/if}
		</div>
		<div class="relative min-w-0">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<!-- Keep the scroll region keyboard-focusable so it can be scrolled without a pointer. -->
			<div
				bind:this={dailyCarousel}
				id="daily-menu-carousel-{restaurant.slug}"
				role="region"
				aria-label="Tagesgerichte für {restaurant.restaurantName} nach Wochentag"
				tabindex="0"
				onscroll={updateScrollButtons}
				class="daily-menu-carousel grid min-w-0 snap-x snap-mandatory auto-cols-[88%] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain sm:snap-none sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 sm:overflow-visible lg:grid-cols-5"
			>
				{#each days as day (day.date)}
					{@const isToday = !isStale && day.date === todayDate}
					<div
						class={[
							'menu-card menu-day flex min-w-0 snap-center flex-col gap-2 rounded-lg p-2.5 sm:snap-none sm:p-3',
							{
								'menu-day--today': isToday,
								'menu-day--muted': !isToday && day.date !== todayDate
							}
						]}
					>
						<h4
							class="menu-day__title flex items-center justify-between gap-2 text-sm font-semibold capitalize"
							aria-current={isToday ? 'date' : undefined}
						>
							<span class="truncate">
								{day.name}
								<span class={['font-normal tabular-nums', { 'stale-menu-date': isStale }]}>
									{day.label}
								</span>
							</span>
							{#if isToday}
								<span
									class="today-badge shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold tracking-wide uppercase"
								>
									Heute
								</span>
							{/if}
						</h4>
						{#each dailyMenus.filter((menu) => menu.validFrom === day.date) as menu (menu.id)}
							{#each menu.items as item (item.id)}
								{@const title = withoutPrices(item.name)}
								{@const category = item.category ? withoutPrices(item.category) : null}
								{@const description = withoutPrices(item.description)}
								{@const matches = matchingFavorites(
									`${item.name} ${item.category ?? ''} ${item.description}`
								)}
								<div
									class={[
										'menu-item menu-item--daily space-y-0.5',
										{ 'menu-item--favorite': matches.length > 0 }
									]}
								>
									{#if category}
										<p class="menu-item__category text-[0.7rem] font-semibold uppercase">
											{category}
										</p>
									{/if}
									<div class="menu-item__name text-sm leading-snug font-medium text-white">
										{title}
									</div>
									{#if matches.length > 0}
										<p
											class="menu-item__favorite inline-flex items-center gap-1 text-xs font-medium"
										>
											<i class="fa-solid fa-heart" aria-hidden="true"></i>
											<span>Lieblingsgericht: {matches.join(', ')}</span>
										</p>
									{/if}
									{#if description}
										<p class="menu-item__description text-xs leading-snug">
											{description}
										</p>
									{/if}
								</div>
							{/each}
						{:else}
							<p class="menu-item__empty text-xs">Kein Tagesgericht angegeben</p>
						{/each}
					</div>
				{/each}
			</div>
			<div
				class="pointer-events-none absolute -inset-x-1 top-1/2 z-10 h-9 -translate-y-1/2 sm:hidden"
			>
				<button
					type="button"
					onclick={() => scrollDays(-1)}
					disabled={!canScrollBackward}
					class={[
						'carousel-chevron pointer-events-auto absolute top-0 left-0 inline-flex size-9 items-center justify-center rounded-full',
						{ 'carousel-chevron--hidden': !canScrollBackward }
					]}
					aria-label="Vorheriger Tag"
					aria-controls="daily-menu-carousel-{restaurant.slug}"
					title="Vorheriger Tag"
				>
					<i class="fa-solid fa-chevron-left text-xs" aria-hidden="true"></i>
				</button>
				<button
					type="button"
					onclick={() => scrollDays(1)}
					disabled={!canScrollForward}
					class={[
						'carousel-chevron pointer-events-auto absolute top-0 right-0 inline-flex size-9 items-center justify-center rounded-full',
						{ 'carousel-chevron--hidden': !canScrollForward }
					]}
					aria-label="Nächster Tag"
					aria-controls="daily-menu-carousel-{restaurant.slug}"
					title="Nächster Tag"
				>
					<i class="fa-solid fa-chevron-right text-xs" aria-hidden="true"></i>
				</button>
			</div>
		</div>
	</section>
{/if}
