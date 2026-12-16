import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    rules: {
      // La app sincroniza estado de sesión/datos de Supabase dentro de efectos.
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
