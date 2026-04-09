/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'neon-cyan': '#00E5FF',
                'neon-purple': '#7B2FFF',
                'neon-green': '#00FF88',
                'neon-red': '#FF4444',
                'bg-primary': '#0A0E1A',
                'bg-secondary': '#0D1526',
                'bg-card': '#111827',
                'bg-glass': 'rgba(17, 24, 39, 0.8)',
            },
            boxShadow: {
                'neon-cyan': '0 0 20px rgba(0, 229, 255, 0.3)',
                'neon-purple': '0 0 20px rgba(123, 47, 255, 0.3)',
                'neon-green': '0 0 20px rgba(0, 255, 136, 0.3)',
            },
            fontFamily: {
                'sans': ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
            animation: {
                'pulse-neon': 'pulse-neon 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'float': 'float 6s ease-in-out infinite',
                'grid-flow': 'grid-flow 20s linear infinite',
            },
            keyframes: {
                'pulse-neon': {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.5 },
                },
                'float': {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
                'grid-flow': {
                    '0%': { transform: 'translateY(0)' },
                    '100%': { transform: 'translateY(-100%)' },
                }
            }
        },
    },
    plugins: [],
}
