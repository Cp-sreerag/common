import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNativePlatform = (): boolean => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

export async function syncNativeStatusBar(theme: 'light' | 'dark'): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    // In Capacitor StatusBar: Style.Dark = dark icons (for light backgrounds),
    // Style.Light = light icons (for dark backgrounds).
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Light : Style.Dark,
    });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#111318' : '#F4F3EF',
    });
  } catch {
    // Safe fallback if WebView plugin unavailable
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore
  }
}

export function subscribeHardwareBack(onBack: () => boolean): () => void {
  if (!isNativePlatform()) return () => undefined;
  const handlePromise = CapApp.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      CapApp.exitApp();
    }
  });
  return () => {
    handlePromise.then((h) => h.remove()).catch(() => undefined);
  };
}

export function subscribeNetworkStatus(onChange: (connected: boolean) => void): () => void {
  const onOnline = () => onChange(true);
  const onOffline = () => onChange(false);
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);

  let nativeCleanup = () => undefined;
  if (isNativePlatform()) {
    Network.getStatus()
      .then((s) => onChange(s.connected))
      .catch(() => undefined);
    const p = Network.addListener('networkStatusChange', (s) => onChange(s.connected));
    nativeCleanup = () => {
      p.then((h) => h.remove()).catch(() => undefined);
    };
  }

  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    nativeCleanup();
  };
}
