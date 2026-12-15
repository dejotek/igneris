import { HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { UserStatus } from '@igneris/contracts';
import { isUUID } from 'class-validator';
import type { Repository } from 'typeorm';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import { JWT_ALGORITHM, JWT_AUDIENCE, JWT_ISSUER } from '../auth.constants.js';
import type { AccessTokenPayload } from '../auth.constants.js';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { Session } from '../entities/session.entity.js';

function createUnauthorizedException(): ApiException {
  return new ApiException(HttpStatus.UNAUTHORIZED, {
    code: 'UNAUTHORIZED',
    title: 'Wymagane uwierzytelnienie',
    detail: 'Wymagane jest ważne uwierzytelnienie.',
  });
}

function extractBearerToken(
  authorizationHeader: string | string[] | undefined,
): string | null {
  if (typeof authorizationHeader !== 'string') {
    return null;
  }

  const [scheme, token, extra] = authorizationHeader.split(' ');

  if (scheme !== 'Bearer' || !token || extra !== undefined) {
    return null;
  }

  return token;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);

    if (!token) {
      throw createUnauthorizedException();
    }

    let payload: AccessTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
    } catch {
      throw createUnauthorizedException();
    }

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      !isUUID(payload.sub) ||
      !isUUID(payload.sid)
    ) {
      throw createUnauthorizedException();
    }

    const session = await this.sessionRepository
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.user', 'user')
      .where('session.id = :sessionId', { sessionId: payload.sid })
      .andWhere('session.userId = :userId', { userId: payload.sub })
      .getOne();

    const now = new Date();
    const user = session?.user;

    if (
      !session ||
      !user ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= now.getTime() ||
      user.status !== UserStatus.ACTIVE ||
      user.emailVerifiedAt === null ||
      user.approvedAt === null
    ) {
      throw createUnauthorizedException();
    }

    request.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      departmentId: user.departmentId,
      sessionId: session.id,
    };

    return true;
  }
}
