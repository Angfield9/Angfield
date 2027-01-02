import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    // The approved design's own breakpoints, widest first so that a narrower one always wins.
    screens: { desk: { min: "761px" }, tab: { max: "760px" }, card: { max: "640px" }, phone: { max: "600px" }, tiny: { max: "380px" }, mini: { max: "360px" } },
    extend: {
      colors: {
        primary: "var(--primary)", emphasis: "var(--emphasis)", bright: "var(--bright)",
        ink: "var(--ink)", body: "var(--body)", muted: "var(--muted)", soft: "var(--soft)", pill: "var(--pill)", navy: "var(--navy)", line: "var(--line)",
      },
      keyframes: {
        "hero-enter": { from: { opacity: "0", transform: "translateY(24px)" }, to: { opacity: "1", transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "orb-float": { from: { transform: "translate3d(0,0,0)" }, to: { transform: "translate3d(0,-18px,0)" } },
        "modal-in": { from: { opacity: ".5", transform: "translateY(14px) scale(.985)" }, to: { opacity: "1", transform: "none" } },
        "drawer-in": { from: { transform: "translateX(105%)" }, to: { transform: "none" } },
        "drawer-out": { from: { transform: "none" }, to: { transform: "translateX(105%)" } },
        "fade-out": { from: { opacity: "1" }, to: { opacity: "0" } },
      },
      animation: {
        "hero-enter": "hero-enter .9s cubic-bezier(.2,.7,.2,1) both", "fade-in": "fade-in .8s ease both", "orb-float": "orb-float 9s ease-in-out infinite alternate",
        "modal-in": "modal-in .35s cubic-bezier(.2,.7,.2,1) both", "drawer-in": "drawer-in .32s cubic-bezier(.2,.75,.2,1)", "drawer-out": "drawer-out .24s ease-in forwards",
        "overlay-in": "fade-in .25s ease both", "overlay-out": "fade-out .24s ease both",
      },
    },
  },
  // The reset would shrink every heading to body size; globals.css styles plain HTML elements instead.
  corePlugins: { preflight: false },
  plugins: [],
} satisfies Config;
