import { vocabItems } from "@/data/vocab";
import { packs } from "@/data/packs";
import { Pack, VocabItem, VocabMetadata } from "@/lib/types";

const generatedCache: Record<string, VocabItem[]> = {};
let metadataCache: VocabMetadata | null = null;
let allItemsCache: VocabItem[] | null = null;

async function loadMetadata(): Promise<VocabMetadata> {
  if (metadataCache) return metadataCache;
  try {
    const mod = await import("@/data/generated/metadata.json");
    metadataCache = mod.default as VocabMetadata;
  } catch {
    metadataCache = { totalGenerated: 0, bands: { beginner: 0, intermediate: 0, advanced: 0 }, packCounts: {} };
  }
  return metadataCache;
}

async function loadBand(band: string): Promise<VocabItem[]> {
  if (generatedCache[band]) return generatedCache[band];
  try {
    const mod = await import(`@/data/generated/words-${band}.json`);
    const items = (mod.default as VocabItem[]).map((item) => ({
      ...item,
      tags: item.tags || [],
    }));
    generatedCache[band] = items;
    return items;
  } catch {
    generatedCache[band] = [];
    return [];
  }
}

export async function loadAllGeneratedItems(): Promise<VocabItem[]> {
  if (allItemsCache) return allItemsCache;
  const [beginner, intermediate, advanced] = await Promise.all([
    loadBand("beginner"),
    loadBand("intermediate"),
    loadBand("advanced"),
  ]);
  allItemsCache = [...beginner, ...intermediate, ...advanced];
  return allItemsCache;
}

export function getCuratedItems(): VocabItem[] {
  return vocabItems;
}

export async function getAllItems(): Promise<VocabItem[]> {
  const generated = await loadAllGeneratedItems();
  return [...vocabItems, ...generated];
}

export async function getItemsByPack(packId: string): Promise<VocabItem[]> {
  const all = await getAllItems();
  return all.filter((item) => item.packId === packId);
}

export async function getItemsByIds(ids: string[]): Promise<VocabItem[]> {
  const idSet = new Set(ids);
  const all = await getAllItems();
  return all.filter((item) => idSet.has(item.id));
}

export async function getTotalCount(): Promise<number> {
  const meta = await loadMetadata();
  return vocabItems.length + meta.totalGenerated;
}

export async function getPackCounts(): Promise<Record<string, number>> {
  const meta = await loadMetadata();
  const counts: Record<string, number> = { ...meta.packCounts };
  for (const item of vocabItems) {
    counts[item.packId] = (counts[item.packId] || 0) + 1;
  }
  return counts;
}

export function getAllPacks(): Pack[] {
  return packs;
}

export async function getAllPacksWithCounts(): Promise<Pack[]> {
  const counts = await getPackCounts();
  return packs.map((pack) => ({
    ...pack,
    itemCount: counts[pack.id] || 0,
  }));
}

export function getPackById(packId: string): Pack | undefined {
  return packs.find((p) => p.id === packId);
}

export async function getSessionItems(
  packId?: string,
  includeQuebecSlang?: boolean
): Promise<VocabItem[]> {
  const all = await getAllItems();
  return all.filter((item) => {
    if (packId && item.packId !== packId) return false;
    if (includeQuebecSlang === false && item.isQuebec) return false;
    return true;
  });
}
