import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { storeRestaurantMenus, type ImportedMenuItem, type ImportedMenuPlan } from './store-menu';
import { extractPdfLines } from './pdf-text';
import { noonSource as source } from './sources';
import { berlinDate } from './date-utils';
const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const dayIndexes = new Map(weekdays.map((day, index) => [day.toLocaleUpperCase('de-DE'), index]));

type WeeklyItem = ImportedMenuItem & { category: string };

function cleanText(value: string): string {
	return value.replace(/\s+/g, ' ').trim();
}

function stripAllergenCodes(value: string): string {
	return value
		.split('\t')
		.map((column) =>
			cleanText(column)
				.replace(/\s*\(\s*[A-Z][A-Z0-9]*(?:\s*,\s*[A-Z][A-Z0-9]*)*\s*\)\s*/g, ' ')
				.replace(/\s+([,.;:!?])/g, '$1')
				.replace(/\s+/g, ' ')
				.trim()
		)
		.join('\t');
}

function normalizeLabel(value: string): string {
	if (value.includes('\t')) return value.split('\t').map(normalizeLabel).join('\t');
	const compact = cleanText(value)
		.replace(/\s/g, '')
		.replace(/[–—]/g, '-')
		.toLocaleUpperCase('de-DE');
	const labels: Record<string, string> = {
		MONTAG: 'Montag',
		'MONTAG-FREITAG': 'Montag – Freitag',
		DIENSTAG: 'Dienstag',
		MITTWOCH: 'Mittwoch',
		DONNERSTAG: 'Donnerstag',
		FREITAG: 'Freitag',
		MITFLEISCH: 'Mit Fleisch',
		FLEISCH: 'Mit Fleisch',
		FLEISCHGERICHT: 'Mit Fleisch',
		FLEISCHGERICHTE: 'Mit Fleisch',
		VEGETARISCH: 'Vegetarisch',
		VEGAN: 'Vegan',
		'WEEKLY-BOWL': 'Weekly Bowl',
		WEEKLYBOWL: 'Weekly Bowl',
		BOWL: 'Weekly Bowl',
		WOCHENSALAT: 'Wochensalat',
		SALAT: 'Salat'
	};
	if (labels[compact]) return labels[compact];
	const spacedVegetarianCategory = cleanText(value).match(
		/^V\s*e\s*g\s*e\s*t\s*a\s*r\s*i\s*s\s*c\s*h\s*\/\s*F\s*i\s*s\s*c\s*h$/i
	);
	if (spacedVegetarianCategory) return 'Vegetarisch / Fisch';
	if (/^V\s*e\s*g\s*e\s*t\s*a\s*r\s*i\s*s\s*c\s*h\s*:/i.test(value)) {
		return value.replace(/^V\s*e\s*g\s*e\s*t\s*a\s*r\s*i\s*s\s*c\s*h\s*:/i, 'Vegetarisch:');
	}
	return cleanText(value);
}

function isoWeek(date: Date): { year: number; week: number } {
	const day = new Date(`${berlinDate(date)}T00:00:00Z`);
	day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
	const year = day.getUTCFullYear();
	const yearStart = new Date(Date.UTC(year, 0, 1));
	const week = Math.ceil(((day.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
	return { year, week };
}

function parsePdfDate(value: unknown): Date | null {
	if (typeof value !== 'string') return null;
	const match = value.match(
		/^D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?(Z|[+-]\d{2}'?\d{2}'?)?/
	);
	if (!match) return null;
	const [, year, month, day, hour = '00', minute = '00', second = '00', zone = 'Z'] = match;
	const normalizedZone =
		zone === 'Z' ? 'Z' : zone.replace("'", '').replace(/([+-]\d{2})(\d{2})/, '$1:$2');
	const parsed = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}${normalizedZone}`);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function weekRange(year: number, week: number): { monday: string; friday: string } {
	const januaryFourth = new Date(Date.UTC(year, 0, 4));
	const monday = new Date(
		Date.UTC(year, 0, 4 - ((januaryFourth.getUTCDay() + 6) % 7) + (week - 1) * 7)
	);
	const friday = new Date(monday);
	friday.setUTCDate(friday.getUTCDate() + 4);
	return { monday: monday.toISOString().slice(0, 10), friday: friday.toISOString().slice(0, 10) };
}

function nextIsoWeek(week: { year: number; week: number }): { year: number; week: number } {
	const { monday } = weekRange(week.year, week.week);
	const nextMonday = new Date(`${monday}T00:00:00Z`);
	nextMonday.setUTCDate(nextMonday.getUTCDate() + 7);
	return isoWeek(nextMonday);
}

function isWeekday(line: string): number | undefined {
	return dayIndexes.get(line.replace(/\s/g, '').toLocaleUpperCase('de-DE'));
}

function weeklyTitle(
	line: string,
	section: 'bowl' | 'salad'
): { name: string; description: string } | null {
	const quoted = line.match(/^[„“"]\s*(.+?)\s*[„“”"](?:\s+(.+))?$/);
	if (quoted) return { name: quoted[1].trim(), description: quoted[2] ?? '' };
	if (section === 'salad' && (line === 'Cheffe' || /^\d+(?:[.,]\d+)?$/.test(line))) {
		return { name: line, description: '' };
	}
	return null;
}

function parseMenuLines(
	lines: string[],
	currentWeek: { year: number; week: number },
	allowNextWeek: boolean
): ImportedMenuPlan[] {
	const weekNumber = lines.map((line) => line.match(/\bKW\.?\s*(\d{1,2})\b/i)).find(Boolean)?.[1];
	const pdfWeek = Number(weekNumber);
	const upcomingWeek = nextIsoWeek(currentWeek);
	const isCurrentWeek = pdfWeek === currentWeek.week;
	const isNextWeek = allowNextWeek && pdfWeek === upcomingWeek.week;
	if (weekNumber && !isCurrentWeek && !isNextWeek) {
		const expectedWeeks = allowNextWeek
			? `${currentWeek.week} oder ${upcomingWeek.week}`
			: `${currentWeek.week}`;
		throw new Error(
			`PDF enthält keine erwartete Kalenderwoche (erwartet: KW ${expectedWeeks}; PDF: KW ${weekNumber}).`
		);
	}

	const menuWeek = isNextWeek ? upcomingWeek : currentWeek;
	const { monday, friday } = weekRange(menuWeek.year, menuWeek.week);
	const dayItems: ImportedMenuItem[][] = weekdays.map(() => []);
	const weeklyItems: WeeklyItem[] = [];
	let dayIndex: number | undefined;
	let dailyCategory: string | null = null;
	let weeklySection: 'bowl' | 'salad' | null = null;
	let dailyColumnsActive = false;
	let dailyColumnItems: (ImportedMenuItem | undefined)[] = [undefined, undefined];
	let pendingWeekly: WeeklyItem | null = null;
	let awaitingBowlVegetarianOption = false;

	const flushWeekly = () => {
		if (awaitingBowlVegetarianOption) {
			throw new Error('Vegetarische Weekly-Bowl-Option hat kein zugehöriges Bowl-Gericht.');
		}
		if (pendingWeekly?.description) weeklyItems.push(pendingWeekly);
		pendingWeekly = null;
	};

	for (const rawLine of lines) {
		let line = normalizeLabel(stripAllergenCodes(rawLine));
		if (!line) continue;
		const inlineDay = line.match(/^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag)\b\s*(.*)$/i);
		const day = inlineDay ? isWeekday(inlineDay[1]) : isWeekday(line);
		if (day !== undefined) {
			flushWeekly();
			dayIndex = day;
			dailyCategory = null;
			dailyColumnsActive = false;
			dailyColumnItems = [undefined, undefined];
			weeklySection = null;
			line = inlineDay?.[2] ?? '';
			if (!line) continue;
		}

		if (/^(?:Weekly[- ]?Bowl|Bowl|Wochensalat)(?:\s+Montag\s*[–-]\s*Freitag)?$/i.test(line)) {
			flushWeekly();
			dayIndex = undefined;
			dailyCategory = null;
			weeklySection = /^Wochensalat/i.test(line) ? 'salad' : 'bowl';
			continue;
		}
		if (/^KW\.?\s*\d{1,2}$/i.test(line) || /^\(?\d+\)?$/.test(line) || /^www\./i.test(line)) {
			if (/^www\./i.test(line)) break;
			continue;
		}

		if (dayIndex !== undefined) {
			if (/DAILY SPECIAL/i.test(line) && /GREEN KITCHEN|PLANT-BASED/i.test(line)) {
				dailyColumnsActive = true;
				continue;
			}
			if (dailyColumnsActive) {
				const columns = line.split('\t');
				if (columns.some((column) => /^(?:Feiertag|geschlossen|keine Angebote)\b/i.test(column))) {
					continue;
				}
				for (const [index, rawColumn] of columns.entries()) {
					const column = cleanText(rawColumn);
					if (!column || index > 1) continue;
					const item = dailyColumnItems[index];
					if (item) {
						item.description = cleanText(`${item.description} ${column}`);
					} else {
						const newItem: ImportedMenuItem = {
							code: '',
							category: index === 0 ? 'Daily Special' : 'Green Kitchen / Plant-Based',
							name: column,
							description: ''
						};
						dayItems[dayIndex].push(newItem);
						dailyColumnItems[index] = newItem;
					}
				}
				continue;
			}
			if (/^(?:Feiertag|geschlossen|keine Angebote)\b/i.test(line)) {
				dailyCategory = null;
				continue;
			}
			const category = line.match(
				/^(Mit Fleisch|Vegan|Vegetarisch(?:\s*\/\s*Fisch)?)(?:\s+|$)(.*)$/i
			);
			if (category) {
				dailyCategory = normalizeLabel(category[1]);
				line = category[2].trim();
				if (!line) continue;
			}
			if (dailyCategory && !/^Tagesgerichte$/i.test(line)) {
				const previousItem = dayItems[dayIndex].at(-1);
				if (line.startsWith('(') && previousItem?.category === dailyCategory) {
					previousItem.description = cleanText(`${previousItem.description} ${line}`);
					continue;
				}
				dayItems[dayIndex].push({
					code: '',
					category: dailyCategory,
					name: line,
					description: ''
				});
				continue;
			}
			continue;
		}

		if (!weeklySection || /^Montag\s*–\s*Freitag$/i.test(line) || /^Dressing\s*:/i.test(line)) {
			continue;
		}
		if (weeklySection === 'salad' && line === 'Salat') continue;

		if (weeklySection === 'bowl') {
			const vegetarian = line.match(/^Vegetarisch:\s*(.+)$/i);
			if (vegetarian) {
				if (!pendingWeekly) {
					throw new Error('Vegetarische Weekly-Bowl-Option hat kein zugehöriges Bowl-Gericht.');
				}
				pendingWeekly.description = cleanText(
					`${pendingWeekly.description} Vegetarisch: ${vegetarian[1]}`
				);
				continue;
			}
			if (line === 'Vegetarisch') {
				if (!pendingWeekly) {
					throw new Error('Vegetarische Weekly-Bowl-Option hat kein zugehöriges Bowl-Gericht.');
				}
				awaitingBowlVegetarianOption = true;
				continue;
			}
			if (awaitingBowlVegetarianOption) {
				const bowl = pendingWeekly;
				if (!bowl) {
					throw new Error('Vegetarische Weekly-Bowl-Option hat kein zugehöriges Bowl-Gericht.');
				}
				bowl.description = cleanText(`${bowl.description} Vegetarisch: ${line}`);
				awaitingBowlVegetarianOption = false;
				continue;
			}
		}

		const title = weeklyTitle(line, weeklySection);
		if (title) {
			flushWeekly();
			pendingWeekly = {
				code: '',
				category: weeklySection === 'bowl' ? 'Weekly Bowl' : 'Wochensalat',
				name:
					weeklySection === 'salad' && /^\d/.test(title.name) ? `Salat ${title.name}` : title.name,
				description: title.description
			};
		} else if (pendingWeekly) {
			pendingWeekly.description = cleanText(`${pendingWeekly.description} ${line}`);
		}
	}
	flushWeekly();

	const dailyPlans = dayItems.flatMap((items, index) => {
		if (items.length === 0) return [];
		const date = new Date(`${monday}T00:00:00Z`);
		date.setUTCDate(date.getUTCDate() + index);
		const validFrom = date.toISOString().slice(0, 10);
		return [{ menuType: 'daily' as const, validFrom, validUntil: validFrom, items }];
	});
	const plans: ImportedMenuPlan[] = [...dailyPlans];
	if (weeklyItems.length > 0) {
		plans.push({ menuType: 'weekly', validFrom: monday, validUntil: friday, items: weeklyItems });
	}
	if (plans.length === 0) {
		const textPreview = lines
			.slice(0, 30)
			.map((line, index) => `${index + 1}: ${line.replace(/\t/g, ' | ').slice(0, 120)}`)
			.join(' | ');
		throw new Error(
			`In der PDF wurden keine Speisepläne erkannt. Extrahierter Text: ${textPreview || '[leer]'}`
		);
	}
	return plans;
}

export async function importNoonMenu(now = new Date()) {
	const response = await fetch(source.url, {
		headers: { 'user-agent': 'LunchMenuBot/1.0 (weekly public menu import)' },
		signal: AbortSignal.timeout(20_000)
	});
	if (!response.ok) throw new Error(`PDF-Quelle antwortete mit HTTP ${response.status}.`);
	const contentType = response.headers.get('content-type') ?? '';
	if (!contentType.includes('application/pdf'))
		throw new Error('Die Quelle hat keine PDF-Datei geliefert.');

	const data = new Uint8Array(await response.arrayBuffer());
	if (data.length === 0 || data.length > 20_000_000)
		throw new Error('PDF-Dateigröße ist ungültig.');
	const loadingTask = getDocument({ data });
	let plans: ImportedMenuPlan[];
	try {
		const document = await loadingTask.promise;
		const metadata = await document.getMetadata();
		const info = metadata.info as Record<string, unknown>;
		const sourceDate = response.headers.get('last-modified')
			? new Date(response.headers.get('last-modified')!)
			: (parsePdfDate(info.ModDate) ?? parsePdfDate(info.CreationDate));
		if (!sourceDate || Number.isNaN(sourceDate.getTime())) {
			throw new Error('Aktualisierungsdatum der PDF wurde nicht gefunden.');
		}

		const age = now.getTime() - sourceDate.getTime();
		if (age < -86_400_000 || age > 14 * 86_400_000) {
			throw new Error(
				'Die PDF ist älter als 14 Tage oder ihr Aktualisierungsdatum liegt in der Zukunft.'
			);
		}

		const currentWeek = isoWeek(now);
		const berlinWeekday = new Date(`${berlinDate(now)}T00:00:00Z`).getUTCDay();
		const allowNextWeek = berlinWeekday === 6 || berlinWeekday === 0;

		const page = await document.getPage(1);
		const content = await page.getTextContent();
		plans = parseMenuLines(
			extractPdfLines(content.items, 0.75, 28).map(normalizeLabel),
			currentWeek,
			allowNextWeek
		);
		page.cleanup();
	} finally {
		await loadingTask.destroy();
	}

	return storeRestaurantMenus(source, source.url, plans, now.getTime());
}
