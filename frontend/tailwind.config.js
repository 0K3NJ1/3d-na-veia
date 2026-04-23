/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Tema Stitch Kinetic Forge
                'surface': '#0a0e1a',
                'surface-low': '#0e1320',
                'surface-high': '#1a1f2f',
                'surface-highest': '#202537',
                'primary': '#81ecff',
                'primary-container': '#00e3fd',
                'secondary': '#e966ff',
                'on-background': '#e2e4f6',
                'outline-variant': '#444756',
                
                // Mapeamento extra retro-compatível c/ variáveis do frontend
                'neon-cyan': '#00E5FF',
                'neon-purple': '#e966ff',
                'neon-green': '#00FF88',
                'neon-red': '#FF4444',
                'bg-primary': '#0A0E1A',
                'bg-secondary': '#0e1320',
                'bg-card': '#1a1f2f',
                'bg-glass': 'rgba(14, 19, 32, 0.6)',
            },
            fontFamily: {
                'sans': ['Space Grotesk', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
            boxShadow: {
                'ambient-primary': '0 0 40px rgba(0, 229, 255, 0.1)',
                'neon-cyan': '0 0 20px rgba(0, 229, 255, 0.3)',
                'neon-purple': '0 0 20px rgba(233, 102, 255, 0.3)',
            },
            animation: {
                'pulse-neon': 'pulse-neon 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            },
            keyframes: {
                'pulse-neon': {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.5 },
                }
            }
        },
    },
    plugins: [],
}
