import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { isDemoRole } from "../../../common/types/demo-role";

type HeaderRequest = { header(name: string): string | undefined };

@Injectable()
export class OrderTransitionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<HeaderRequest>();
    const role = request.header("x-demo-role") ?? "CUSTOMER";
    if (!isDemoRole(role)) {
      throw new ForbiddenException({ code: "INVALID_DEMO_ROLE", message: "Use a recognized demo role." });
    }
    return true;
  }
}
