// MTap colours, font and shadows used by every app
/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFFDF0',
          100: '#FFF9D2',
          200: '#FEF1A4',
          300: '#FDE976',
          400: '#FCDD48',
          500: '#F9C935', // Yellow – Primary (#F9C935)
          600: '#E5B31B', // Golden Yellow Hover
          700: '#C99808',
          800: '#997204',
          900: '#664B01',
          950: '#3D2C00',
        },
        yellow: {
          primary: '#F9C935',
          hover: '#E5B31B',
          light: '#FFF9D2',
        },
        pureblack: '#000000',
        lightgrey: '#F5F5F5',
        charcoal: {
          DEFAULT: '#272324',
          50: '#F5F5F5',
          100: '#E7E6E6',
          200: '#CFCDCE',
          300: '#B4B1B2',
          400: '#8A8587',
          500: '#635E60',
          600: '#433E40',
          700: '#272324', // Charcoal (#272324)
          800: '#1D1A1B',
          900: '#121011',
          950: '#000000', // Pure Black (#000000)
        },
        dark: {
          900: '#000000',
          800: '#1D1A1B',
          700: '#272324',
          600: '#433E40',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans Variable', 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow': '0 0 25px -5px rgba(249, 201, 53, 0.4)',
        'glow-lg': '0 0 35px -5px rgba(249, 201, 53, 0.55)',
        'premium': '0 20px 40px -15px rgba(0, 0, 0, 0.08)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.06)',
      }
    },
  },
};
