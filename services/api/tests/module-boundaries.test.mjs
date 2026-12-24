import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const modules=["auth","users","restaurants","menus","inventory","search","cart","checkout","orders","payments","refunds","delivery","tracking","reviews","favourites","coupons","subscriptions","loyalty","wallet","notifications","support","analytics","admin","ai"];
test("each API domain owns its module boundaries",()=>{for(const name of modules){for(const path of [`src/modules/${name}/${name}.module.ts`,`src/modules/${name}/${name}.controller.ts`,`src/modules/${name}/${name}.service.ts`,`src/modules/${name}/${name}.repository.ts`]) assert.equal(existsSync(path),true,`missing ${path}`)}});
