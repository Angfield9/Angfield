import type { Config } from "tailwindcss";
export default { content: ["./src/**/*.{ts,tsx}"], theme: { extend: { colors: { navy: "#10243A", gold: "#F2B705" } } }, // The reset would shrink every heading to body size; globals.css styles plain HTML elements instead.
 corePlugins: { preflight: false }, plugins: [] } satisfies Config;
