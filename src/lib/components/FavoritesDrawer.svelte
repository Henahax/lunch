<script lang="ts">
	interface Props {
		dialog?: HTMLDialogElement | null;
		favorites: string[];
		favoriteIds: number[];
		favoriteReminderEnabled: boolean[];
		favoritesStorageWarning: string;
		getFavoritePlaceholder: (index: number) => string;
		onUpdateFavorite: (index: number, value: string) => void;
		onToggleFavoriteReminder: (index: number) => Promise<void>;
		onRemoveFavorite: (index: number) => void;
		onAddFavorite: () => void;
	}

	let {
		dialog = $bindable(null),
		favorites,
		favoriteIds,
		favoriteReminderEnabled,
		favoritesStorageWarning,
		getFavoritePlaceholder,
		onUpdateFavorite,
		onToggleFavoriteReminder,
		onRemoveFavorite,
		onAddFavorite
	}: Props = $props();

	function closeOnBackdrop(event: MouseEvent) {
		if (event.target === event.currentTarget) dialog?.close();
	}
</script>

<dialog
	bind:this={dialog}
	onclick={closeOnBackdrop}
	aria-labelledby="favorites-title"
	class="drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-full max-w-md border-0 p-0"
>
	<div class="drawer-panel flex h-full flex-col border-0 sm:border-r">
		<header class="drawer-header flex items-start justify-between gap-4 border-b p-5">
			<div>
				<h2 id="favorites-title" class="text-xl font-bold text-white sm:text-2xl">
					Lieblingsgerichte
				</h2>
				<p class="mt-1.5 text-sm text-[var(--color-text-muted)]">
					Treffer in den Karten markieren, Glocke für Erinnerungen aktivieren.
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
		<div class="grid content-start gap-4 overflow-y-auto p-5">
			{#each favorites as favorite, index (favoriteIds[index])}
				<div class="flex items-end gap-2">
					<label
						class="grid grow gap-1.5 text-xs font-semibold tracking-wide text-[var(--color-text-muted)] uppercase"
					>
						<span>Gericht {index + 1}</span>
						<input
							type="text"
							value={favorite}
							oninput={(event) => onUpdateFavorite(index, event.currentTarget.value)}
							placeholder={getFavoritePlaceholder(index)}
							class="ui-input w-full rounded-lg border px-3 py-2.5 text-sm leading-6 font-normal"
						/>
					</label>
					<button
						type="button"
						onclick={() => onToggleFavoriteReminder(index)}
						aria-label={favoriteReminderEnabled[index]
							? `Erinnerung für Gericht ${index + 1} deaktivieren`
							: `Erinnerung für Gericht ${index + 1} aktivieren`}
						aria-pressed={favoriteReminderEnabled[index]}
						title={favoriteReminderEnabled[index] ? 'Erinnerung aktiv' : 'Erinnerung aktivieren'}
						disabled={!favorite.trim()}
						class={[
							'ui-button inline-flex size-[2.875rem] shrink-0 items-center justify-center rounded-lg border disabled:cursor-not-allowed disabled:opacity-40',
							{ 'text-[var(--color-highlight)]': favoriteReminderEnabled[index] }
						]}
					>
						<i
							class={favoriteReminderEnabled[index] ? 'fa-solid fa-bell' : 'fa-regular fa-bell'}
							aria-hidden="true"
						></i>
					</button>
					<button
						type="button"
						onclick={() => onRemoveFavorite(index)}
						aria-label="Gericht {index + 1} entfernen"
						class="ui-button inline-flex size-[2.875rem] shrink-0 items-center justify-center rounded-lg border hover:text-[var(--color-favorite)]"
					>
						<i class="fa-solid fa-trash" aria-hidden="true"></i>
					</button>
				</div>
			{/each}
			<button
				type="button"
				onclick={onAddFavorite}
				class="ui-button w-full rounded-lg border px-3 py-2.5 text-sm font-medium"
			>
				<i class="fa-solid fa-plus mr-2 text-[var(--color-accent)]" aria-hidden="true"></i>
				Weiteres Gericht hinzufügen
			</button>
			<p class="text-xs leading-relaxed text-[var(--color-text-muted)]">
				Nur in diesem Browser gespeichert. Erinnerungen erscheinen zwischen 11 und 20 Uhr.
			</p>
			{#if favoritesStorageWarning}
				<p class="text-xs font-medium text-[var(--color-highlight)]" role="status">
					{favoritesStorageWarning}
				</p>
			{/if}
		</div>
	</div>
</dialog>
