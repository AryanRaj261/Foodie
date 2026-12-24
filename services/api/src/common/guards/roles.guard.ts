import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { isDemoRole, type DemoRole } from "../types/demo-role";
type HeaderRequest = { header(name: string): string | undefined; demoRole?: DemoRole };
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<DemoRole[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!required?.length) return true;
    const request = context.switchToHttp().getRequest<HeaderRequest>();
    const role = request.header("x-demo-role") ?? "CUSTOMER";
    if (!isDemoRole(role) || !required.includes(role)) throw new ForbiddenException({ code: "ROLE_FORBIDDEN", message: "The selected demo role cannot perform this action." });
    request.demoRole = role;
    return true;
  }
}
