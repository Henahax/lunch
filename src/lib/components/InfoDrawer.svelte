<script lang="ts">
	import type { RestaurantImportStatus } from '#lib/types.js';

	interface Props {
		dialog?: HTMLDialogElement | null;
		statuses: RestaurantImportStatus[];
		currentMenuSlugs: string[];
		formatDateTime: (timestamp: number) => string;
		isStale: (timestamp: number) => boolean;
	}

	let {
		dialog = $bindable(null),
		statuses,
		currentMenuSlugs,
		formatDateTime,
		isStale
	}: Props = $props();

	function closeOnBackdrop(event: MouseEvent) {
		if (event.target === event.currentTarget) dialog?.close();
	}
</script>

<dialog
	bind:this={dialog}
	onclick={closeOnBackdrop}
	aria-labelledby="info-title"
	class="drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-full max-w-md border-0 p-0"
>
	<div class="drawer-panel flex h-full flex-col border-0 sm:border-r">
		<header class="drawer-header flex items-start justify-between gap-4 border-b p-5">
			<div>
				<h2 id="info-title" class="text-xl font-bold text-white sm:text-2xl">Informationen</h2>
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
		<div class="grid content-start gap-6 overflow-y-auto p-5">
			<section class="grid gap-3" aria-labelledby="app-help-title">
				<h3 id="app-help-title" class="text-base font-semibold text-white">
					So funktioniert die Seite
				</h3>
				<ul class="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-text)]">
					<li>Tages- und Wochenangebote ansehen, Links zu Originalseiten.</li>
					<li>Lieblingsgerichte markieren und erinnern lassen.</li>
					<li>Restaurants einblenden und sortieren.</li>
					<li>Wünsche und Feedback gerne an Tobias richten.</li>
				</ul>
			</section>

			<section class="grid gap-2.5" aria-labelledby="import-status-title">
				<h3 id="import-status-title" class="text-sm font-semibold text-white">Importstatus</h3>
				<div class="grid gap-2">
					{#each statuses as status (status.sourceSlug)}
						{@const hasError = Boolean(status.lastError)}
						{@const isOutdated =
							!hasError && Boolean(status.lastSuccessAt && isStale(status.lastSuccessAt))}
						{@const isHealthy = !hasError && !isOutdated && Boolean(status.lastSuccessAt)}
						<div
							class="flex items-start gap-2.5 rounded-lg border border-white/6 bg-[color-mix(in_srgb,var(--color-surface-muted)_60%,var(--color-surface))] px-3 py-2 text-xs"
						>
							<span
								class={[
									'mt-1 size-2 shrink-0 rounded-full',
									{
										'bg-[var(--color-favorite)]': hasError,
										'bg-[var(--color-highlight)]': isOutdated,
										'bg-[var(--color-accent)]': isHealthy,
										'bg-[var(--color-text-muted)]': !hasError && !isOutdated && !isHealthy
									}
								]}
								aria-hidden="true"
							></span>
							<p class="leading-relaxed text-[var(--color-text-muted)]">
								<span class="font-semibold text-[var(--color-text)]">
									{status.restaurantName}:
								</span>
								{#if status.lastError}
									Import fehlgeschlagen; {#if currentMenuSlugs.includes(status.sourceSlug)}letzter
										Stand{:else}keine Karte{/if}.
									{#if status.lastSuccessAt}Zuletzt erfolgreich: {formatDateTime(
											status.lastSuccessAt
										)}.{/if}
								{:else if status.lastSuccessAt}
									{#if isStale(status.lastSuccessAt)}
										Möglicherweise veraltet; zuletzt:
									{:else}
										Aktualisiert:
									{/if}
									{formatDateTime(status.lastSuccessAt)}.
								{:else}
									Noch kein erfolgreicher Import.
								{/if}
							</p>
						</div>
					{:else}
						<p class="text-xs text-[var(--color-text-muted)]">Noch keine Importstatus vorhanden.</p>
					{/each}
				</div>
			</section>
		</div>
	</div>
</dialog>
