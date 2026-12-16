const appDir = __dirname.replace(/\\/g, '/');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    `${appDir}/src/app/**/*.{js,ts,jsx,tsx,mdx}`,
    `${appDir}/src/components/**/*.{js,ts,jsx,tsx,mdx}`,
    `${appDir}/src/features/**/*.{js,ts,jsx,tsx,mdx}`,
  ],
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
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        kanz: ['var(--font-kanz)', 'AlKanz', 'serif'],
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};
