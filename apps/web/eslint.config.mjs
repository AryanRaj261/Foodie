import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      // Restaurant imagery is intentionally remote and CMS-ready; migration to
      // next/image waits for the production image-domain/loader decision.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "node_modules/**", "public/**"]),
]);
