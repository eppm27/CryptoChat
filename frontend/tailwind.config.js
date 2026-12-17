/** @type {import('tailwindcss').Config} */
// Calm terminal theme: amber on a near-black screen, used sparingly.
// The colour names the pages already use are remapped, so `bg-white` is a panel,
// `neutral-900` is the main text, `primary` is amber, `secondary` is Bit's cyan,
// `success` is the up green and `danger` the down red.
const ink = {
  50: "#0C0D0A", // screen
  100: "#10120D", // panel
  200: "#2E2E24", // rules and dividers
  300: "#6E6A52", // borders of anything you can click or type in (3.5:1 on the screen)
  400: "#9A9580", // muted text (6:1 on the screen)
  500: "#9A9580",
  600: "#B5AF97",
  700: "#D2CBB2",
  800: "#E2DBC2",
  900: "#E6E0CC", // main text
  950: "#F5EFDB",
};

const amber = {
  50: "#1A1608",
  100: "#2A2412", // selected row
  200: "#4A3B10",
  300: "#8A6A10",
  400: "#E09C00",
  500: "#FFB000",
  600: "#FFB000",
  700: "#FFC233",
  800: "#FFD36B",
  900: "#FFE3A0",
  950: "#FFF1D0",
};

const cyan = {
  50: "#0D1418",
  100: "#10232B",
  200: "#16394A",
  300: "#2F6F8C",
  400: "#5CC3F0",
  500: "#7FD8FF",
  600: "#7FD8FF",
  700: "#A6E5FF",
  800: "#C7EFFF",
  900: "#E3F7FF",
  950: "#F1FBFF",
};

const green = {
  50: "#0F2116",
  100: "#133020",
  200: "#1C4A30",
  300: "#2F7A4D",
  400: "#4CC877",
  500: "#5FE08A",
  600: "#5FE08A",
  700: "#7FEAA3",
  800: "#A0F0BB",
  900: "#C8F7D8",
  950: "#E4FBEC",
};

const red = {
  50: "#2A1010",
  100: "#3A1414",
  200: "#5A1C1C",
  300: "#9A3030",
  400: "#F05555",
  500: "#FF6B6B",
  600: "#FF6B6B",
  700: "#FF8E8E",
  800: "#FFB0B0",
  900: "#FFD0D0",
  950: "#FFE8E8",
};

const none = "none";

export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    // Terminals have square corners. `full` stays round for status dots.
    borderRadius: {
      none: "0",
      sm: "0",
      DEFAULT: "0",
      md: "0",
      lg: "0",
      xl: "0",
      "2xl": "0",
      "3xl": "0",
      "4xl": "0",
      full: "0",
    },
    // Flat screen: no soft drop shadows anywhere.
    boxShadow: {
      xs: none,
      sm: none,
      DEFAULT: none,
      md: none,
      lg: none,
      xl: none,
      "2xl": none,
      inner: none,
      glow: none,
      superdark: none,
      card: none,
      "card-hover": none,
      none,
    },
    extend: {
      colors: {
        white: ink[100],
        black: ink[50],
        neutral: ink,
        gray: ink,
        slate: ink,
        primary: amber,
        yellow: amber,
        blue: amber,
        secondary: cyan,
        success: green,
        green,
        danger: red,
        red,
        screen: ink[50],
        panel: ink[100],
        rule: ink[200],
        muted: ink[400],
        cream: ink[900],
        amber: amber[500],
        bit: cyan[500],
        up: green[500],
        down: red[500],
        selected: amber[100],
        customNavyBlue: amber[500],
        customTableBlue: amber[100],
        customYellow: amber[500],
        border: ink[200],
        background: ink[50],
        foreground: ink[900],
      },
      fontFamily: {
        sans: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
        display: ["VT323", '"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      animation: {
        "fade-in": "fadeIn 0.2s steps(4) both",
        "slide-down": "fadeIn 0.15s steps(3) both",
        blink: "blink 1s steps(1) infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        blink: {
          "50%": { opacity: "0" },
        },
      },
      spacing: {
        18: "4.5rem",
      },
      screens: {
        xs: "475px",
      },
    },
  },
  plugins: [],
};
