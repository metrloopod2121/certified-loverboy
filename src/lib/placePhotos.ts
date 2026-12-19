import catalog from "@/lib/placePhotoCatalog.json";

function normalizeTitle(title: string): string {
  return title.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

const photos = new Map(catalog.map((photo) => [normalizeTitle(photo.title), photo]));

export function getPlacePhoto(title: string) {
  return photos.get(normalizeTitle(title)) ?? null;
}
