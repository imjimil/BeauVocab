import { vocabItems } from "@/data/vocab";
import { packs } from "@/data/packs";
import { Pack, VocabItem } from "@/lib/types";

export function getAllPacks(): Pack[] {
  return packs.map((pack) => ({
    ...pack,
    itemCount: vocabItems.filter((item) => item.packId === pack.id).length,
  }));
}

export function getPackById(packId: string): Pack | undefined {
  const pack = packs.find((p) => p.id === packId);
  if (!pack) return undefined;
  return {
    ...pack,
    itemCount: vocabItems.filter((item) => item.packId === packId).length,
  };
}

export function getItemsByPack(packId: string): VocabItem[] {
  return vocabItems.filter((item) => item.packId === packId);
}

export function getAllItems(): VocabItem[] {
  return vocabItems;
}

export function getItemById(id: string): VocabItem | undefined {
  return vocabItems.find((item) => item.id === id);
}

export function getQuebecItems(): VocabItem[] {
  return vocabItems.filter((item) => item.isQuebec);
}
