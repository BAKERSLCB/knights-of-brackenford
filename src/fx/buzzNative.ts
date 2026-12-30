// src/fx/buzzNative.ts — the phone's own haptics, in the iPhone and Android apps. Only ever loaded by the import in
// buzz.ts, which the website's build leaves out along with this file.
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { APP_PLATFORM } from '../platform';
import type { Strength } from './mixer';

/** The plugin's selection tick is a tenth of a second on Android, which is no tick. */
const TICK_MS = 12;

export async function buzz(strength: Strength): Promise<void> {
  switch (strength) {
    case 'light': return Haptics.impact({ style: ImpactStyle.Light });
    case 'medium': return Haptics.impact({ style: ImpactStyle.Medium });
    case 'heavy': return Haptics.impact({ style: ImpactStyle.Heavy });
    case 'win': return Haptics.notification({ type: NotificationType.Success });
    case 'tick':
      if (APP_PLATFORM === 'android') return Haptics.vibrate({ duration: TICK_MS });
      await Haptics.selectionStart(); await Haptics.selectionChanged(); await Haptics.selectionEnd();
  }
}
