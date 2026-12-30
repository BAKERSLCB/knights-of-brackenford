// src/core/storage/capacitorFiles.ts — the iOS app's native file calls (Capacitor Filesystem),
// for the save mirror (nativeMirror.ts). Only ever reached through a dynamic import in the iOS
// build, so the web bundle has no static path to the plugin.

import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { NativeFiles } from './nativeMirror';

/** The mirror's directory, under the app's Library: not shown in Files, included in device backups. */
const MIRROR_DIR = 'brackenford-saves';
async function exists(path: string, directory: Directory): Promise<boolean> {
  try {
    await Filesystem.stat({ path, directory });
    return true;
  } catch {
    return false;
  }
}

/** The save mirror's files, flat in Library/brackenford-saves. */
export function capacitorFiles(): NativeFiles {
  const dir = Directory.Library;
  const at = (name: string): string => `${MIRROR_DIR}/${name}`;
  return {
    async list() {
      try {
        const { files } = await Filesystem.readdir({ path: MIRROR_DIR, directory: dir });
        return files.filter((f) => f.type === 'file').map((f) => f.name);
      } catch (err) {
        if (!(await exists(MIRROR_DIR, dir))) return []; // first launch: no mirror yet
        throw err;
      }
    },
    exists: (name) => exists(at(name), dir),
    async read(name) {
      const { data } = await Filesystem.readFile({ path: at(name), directory: dir, encoding: Encoding.UTF8 });
      return typeof data === 'string' ? data : await data.text();
    },
    async write(name, text) {
      await Filesystem.writeFile({ path: at(name), directory: dir, data: text, encoding: Encoding.UTF8, recursive: true });
    },
    async rename(from, to) {
      await Filesystem.rename({ from: at(from), to: at(to), directory: dir, toDirectory: dir });
    },
    async remove(name) {
      try {
        await Filesystem.deleteFile({ path: at(name), directory: dir });
      } catch (err) {
        if (await exists(at(name), dir)) throw err; // already gone is a successful delete
      }
    },
  };
}
