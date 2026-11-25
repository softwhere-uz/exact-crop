// exact-crop/data: writes what the cropper kept, with the platform's own
// decoder and encoder (`storage.fs.transformImage`).

const TYPES = { jpeg: 'image/jpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic' };
const DEFAULT_FOLDER = 'app:/tmp/exact-crop';

const bad = (message) => { throw new TypeError(`exact-crop: ${message}`); };
const whole = (value, name) => Number.isInteger(value) ? value : bad(`${name} is a whole number, not ${value}`);

/** A short name that is the same for the same text (FNV-1a, 32 bits, twice). */
function nameOf(text) {
  const hash = (seed) => {
    let h = seed >>> 0;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(16).padStart(8, '0');
  };
  return hash(0x811c9dc5) + hash(0x9dc5811c);
}

/** The `transformImage` options for a rect from the cropper. */
export function transformOptions(rect, options = {}) {
  if (!rect || typeof rect !== 'object') bad('rect is the record the cropper sends');
  const x = whole(rect.x, 'rect.x'), y = whole(rect.y, 'rect.y');
  const width = whole(rect.width, 'rect.width'), height = whole(rect.height, 'rect.height');
  if (x < 0 || y < 0 || width < 1 || height < 1) bad('rect is inside the picture, a pixel or more each way');
  const rotate = rect.rotate ?? 0;
  if (![0, 90, 180, 270].includes(rotate)) bad(`rect.rotate is 0, 90, 180 or 270, not ${rotate}`);
  const { format, quality, metadata } = options;
  if (format !== undefined && !Object.hasOwn(TYPES, format)) bad(`format is jpeg, png, webp or heic, not ${format}`);
  if (quality !== undefined && !(quality >= 0 && quality <= 1)) bad(`quality is from 0 to 1, not ${quality}`);
  if (options.width !== undefined && whole(options.width, 'width') < 1) bad('width is 1 or more');
  return {
    ...(rotate === 0 ? {} : { rotate }),
    ...(rect.flip ? { flip: 'horizontal' } : {}),
    crop: { x, y, width, height },
    // Never enlarged: a small crop keeps its own pixels.
    ...(options.width !== undefined && options.width < width ? { resizeWidth: options.width, resizeQuality: 'high' } : {}),
    ...(format === undefined ? {} : { type: TYPES[format] }),
    ...(quality === undefined ? {} : { quality }),
    ...(metadata === undefined ? {} : { metadata }),
  };
}

/** Writes the crop and resolves to the written file's `app:/` path. */
export async function crop(storage, src, rect, options = {}) {
  if (typeof src !== 'string' || !src.startsWith('app:/')) bad(`src is an app:/ file, not ${src}; copy a pick or a download to one first`);
  const edit = transformOptions(rect, options);
  const to = options.to ?? `${DEFAULT_FOLDER}/${nameOf(`${src} ${JSON.stringify(edit)}`)}`;
  if (typeof to !== 'string' || !to.startsWith('app:/')) bad(`to is an app:/ file, not ${to}`);
  const folder = to.slice(0, to.lastIndexOf('/'));
  await storage.fs.mkdir(folder);
  const written = await storage.fs.transformImage(src, to, edit);
  return written.path;
}
