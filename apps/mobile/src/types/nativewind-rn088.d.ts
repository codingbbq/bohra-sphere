/**
 * NativeWind v4 className support for React Native 0.88.
 *
 * RN 0.88 ships generated "strict API" types where each props interface is
 * declared in its own file and re-exported from "react-native". The
 * `declare module "react-native"` augmentation bundled with
 * react-native-css-interop therefore never merges. We augment the declaring
 * modules directly instead (relative paths resolve through the pnpm symlink to
 * the same real files TypeScript already loaded).
 */
import 'react-native';

declare module '../../node_modules/react-native/types_generated/Libraries/Components/View/ViewPropTypes' {
  interface ViewProps {
    className?: string;
    cssInterop?: boolean;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Text/TextProps' {
  interface TextProps {
    className?: string;
    cssInterop?: boolean;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Components/Pressable/Pressable' {
  interface PressableProps {
    className?: string;
    cssInterop?: boolean;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Components/TextInput/TextInput.flow' {
  interface TextInputProps {
    className?: string;
    placeholderClassName?: string;
    cssInterop?: boolean;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Components/ScrollView/ScrollView' {
  interface ScrollViewProps {
    className?: string;
    contentContainerClassName?: string;
    indicatorClassName?: string;
    cssInterop?: boolean;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Image/ImageProps' {
  interface ImagePropsBase {
    className?: string;
    cssInterop?: boolean;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Components/Keyboard/KeyboardAvoidingView' {
  interface KeyboardAvoidingViewProps {
    className?: string;
    contentContainerClassName?: string;
  }
}

declare module '../../node_modules/react-native/types_generated/Libraries/Components/Switch/Switch' {
  interface SwitchProps {
    className?: string;
    cssInterop?: boolean;
  }
}
