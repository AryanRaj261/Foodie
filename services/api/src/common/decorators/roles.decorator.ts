import { SetMetadata } from "@nestjs/common";
import type { DemoRole } from "../types/demo-role";
export const ROLES_KEY = "foodie:roles";
export const Roles = (...roles: DemoRole[]) => SetMetadata(ROLES_KEY, roles);
