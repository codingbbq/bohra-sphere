const appDir = __dirname.replace(/\\/g, '/');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    `${appDir}/App.tsx`,
    `${appDir}/index.ts`,
    `${appDir}/src/**/*.{ts,tsx}`,
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#F6F7F9',
        surface: '#FFFFFF',
        hairline: '#E5E7EB',
        ink: '#0F172A',
        muted: '#64748B',
        brand: '#18181B',
        cobalt: '#2563EB',
      },
      fontFamily: {
        sans: ['Inter', 'Inter_400Regular', 'System'],
        inter: ['Inter_400Regular', 'Inter'],
        'inter-medium': ['Inter_500Medium', 'Inter'],
        'inter-semibold': ['Inter_600SemiBold', 'Inter'],
        'inter-bold': ['Inter_700Bold', 'Inter'],
        kanz: ['AlKanz'],
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
      height: {
        touch: '44px',
      },
      width: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};
