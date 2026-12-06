import type { ImageMetadata } from "astro";
import { SITE, worksMeta, type WorkMeta } from "./works-meta";
import aeraThumb from "./works/aera/thumbnail.png";
import unfinoThumb from "./works/unfino/thumbnail.png";

export { SITE, worksMeta, type WorkMeta };

/** Every work in the gallery. Add an entry here and the gallery + work dock list it automatically. */
export interface Work extends WorkMeta {
  /** Captured preview screenshot of the work (16:10 recommended). */
  thumbnail: ImageMetadata;
}

const THUMBNAILS: Record<string, ImageMetadata> = {
  aera: aeraThumb,
  unfino: unfinoThumb,
};

export const works: Work[] = worksMeta.map((meta) => ({
  ...meta,
  thumbnail: THUMBNAILS[meta.slug],
}));
