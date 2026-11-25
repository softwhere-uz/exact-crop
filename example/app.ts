// The exact-crop example's data module: writes the sample picture to a file
// once, and crops whichever picture is shown.
import type { Answer, Result, Sources, Storage } from './app.contract.d.ts';
import { crop } from 'exact-crop/data';
import { SAMPLE } from './sample.ts';

export const grants = 'fs.read app:/tmp\nfs.write app:/tmp';

const SAMPLE_PATH = 'app:/tmp/sample.png';

async function samplePath(storage: Storage): Promise<string> {
  await storage.fs.atomicWriteFile(SAMPLE_PATH, Uint8Array.from(atob(SAMPLE), (c) => c.charCodeAt(0)));
  return SAMPLE_PATH;
}

const sources: Sources = {
  sample: async (_args, _store, storage): Promise<Result<'sample'>> => ({ path: await samplePath(storage) }),
  // A refusal (`unsupported` on Linux and Windows) is a reply for the screen to say.
  cropPicture: async ([src, rect, width], _store, storage): Promise<Result<'cropPicture'>> => {
    try {
      return { path: await crop(storage, src, rect, { width, format: 'jpeg', metadata: 'none' }), code: '' };
    } catch (error) {
      return { path: '', code: String((error as { code?: string }).code ?? (error as Error).message) };
    }
  },
};
export const answer: Answer = (source, args, store, storage, native) => sources[source](args, store, storage, native);
