// Types for exact-crop/data. `CropRect` matches the Contract shape.

/** What the cropper kept: whole pixels of the turned and mirrored picture. */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Clockwise degrees: 0, 90, 180 or 270. */
  rotate?: number;
  /** Mirrors left and right, after the turn. */
  flip?: boolean;
  pictureWidth?: number;
  pictureHeight?: number;
}

export type CropFormat = 'jpeg' | 'jpg' | 'png' | 'webp' | 'heic';

export interface CropOptions {
  /** The most pixels across; the height follows. Never enlarges. */
  width?: number;
  /** Unsaid, the source's own where the host writes it, else JPEG. */
  format?: CropFormat;
  /** 0 to 1, for a format that loses detail. The host's 0.9 unsaid. */
  quality?: number;
  /** What to keep of the photo's EXIF. The host's `keep` unsaid. */
  metadata?: 'keep' | 'no-location' | 'none';
  /** The `app:/` file to write. Unsaid, one under `app:/tmp/exact-crop`, the same for the same crop. */
  to?: string;
}

/** The part of Exact's `Storage` that `crop` uses. */
export interface CropStorage {
  fs: {
    // Methods, so that Exact's own `Storage` is assignable whatever its narrower option types.
    mkdir(path: string): Promise<unknown>;
    transformImage(from: string, to: string, options?: any): Promise<{ path: string }>;
  };
}

/** The `transformImage` options `crop` passes, for an app that calls it itself. */
export function transformOptions(rect: CropRect, options?: CropOptions): {
  rotate?: number;
  flip?: 'horizontal';
  crop: { x: number; y: number; width: number; height: number };
  resizeWidth?: number;
  resizeQuality?: 'high';
  type?: string;
  quality?: number;
  metadata?: 'keep' | 'no-location' | 'none';
};

/**
 * Writes what `rect` keeps of `src` and resolves to the written file's path.
 * Needs the grants `fs.read` on `src` and `fs.read`/`fs.write` on the file written.
 * Rejects with transformImage's `code`: `unsupported` on Linux and Windows, which have no image encoder.
 */
export function crop(storage: CropStorage, src: string, rect: CropRect, options?: CropOptions): Promise<string>;
