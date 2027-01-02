import { defineConfig, globalIgnores } from "eslint/config";
import { FlatCompat } from "@eslint/eslintrc";
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });
export default defineConfig([
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  // Photos are already resized before upload, so plain <img> avoids Vercel image charges.
  { rules: { "@typescript-eslint/no-explicit-any": "warn", "@next/next/no-img-element": "off" } },
  globalIgnores([".next/**", "node_modules/**", "next-env.d.ts", "public/sw.js", "spck-preview/**"]),
]);
