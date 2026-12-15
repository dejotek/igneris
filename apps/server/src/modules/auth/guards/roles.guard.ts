import { HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@igneris/contracts';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, {
        code: 'UNAUTHORIZED',
        title: 'Wymagane uwierzytelnienie',
        detail: 'Wymagane jest ważne uwierzytelnienie.',
      });
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ApiException(HttpStatus.FORBIDDEN, {
        code: 'FORBIDDEN',
        title: 'Brak uprawnień',
        detail: 'Nie masz uprawnień do wykonania tej operacji.',
      });
    }

    return true;
  }
}
