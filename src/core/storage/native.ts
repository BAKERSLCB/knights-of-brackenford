// src/core/storage/native.ts — starts the iOS app's native copy of the saves at boot. Off iOS
// it does nothing, and the Capacitor plugin (capacitorFiles.ts) is only ever loaded by a dynamic
// import on iOS. It sits behind IOS_CODE (platform.ts), so a build where that is false drops it.
import { browserStorage, browserStorageKeys, setMirroredStorage } from './local';
import { startNativeMirror, type MirrorStart } from './nativeMirror';
import { IOS_CODE } from './platform';

/** main.ts awaits this once, before anything reads a save. */
export async function bootNativeMirror(): Promise<MirrorStart> {
  return (await startNativeMirror({
    ios: IOS_CODE, storage: browserStorage(), keys: browserStorageKeys,
    loadFiles: () => IOS_CODE ? import('./capacitorFiles').then((m) => m.capacitorFiles()) : Promise.reject(new Error('not an iOS build')),
    install: setMirroredStorage,
  })).start;
}
