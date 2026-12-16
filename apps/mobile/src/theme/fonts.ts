import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

/**
 * Loads Inter (UI/Data primary font -> `font-sans`) and AlKanz / Kanz-al-Marjaan
 * (Lisan-ud-Dawat & Arabic script font -> `font-kanz`).
 */
export function useAppFonts(): { fontsLoaded: boolean; fontError: Error | null } {
  const [fontsLoaded, fontError] = useFonts({
    Inter: Inter_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    AlKanz: require('../../assets/fonts/kanz-al-marjaan-webfont.ttf'),
  });

  return { fontsLoaded, fontError };
}
