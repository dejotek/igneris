import { createHash } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { UserStatus } from '@igneris/contracts';
import type { Repository } from 'typeorm';
import { ApiException } from '../../../common/exceptions/api.exception.js';
import {
  SESSION_ACTIVITY_UPDATE_INTERVAL_MS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_TOKEN_PATTERN,
} from '../auth.constants.js';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { Session } from '../entities/session.entity.js';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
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
    const token = this.extractBearerToken(request);

    if (!token) {
      throw this.createUnauthorizedException();
    }

    const tokenHash = createHash('sha256').update(token, 'utf8').digest('hex');

    const session = await this.sessionRepository
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.user', 'user')
      .where('session.tokenHash = :tokenHash', { tokenHash })
      .getOne();

    const now = new Date();

    if (
      !session ||
      !session.user ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= now.getTime() ||
      now.getTime() - session.lastActivityAt.getTime() >=
        SESSION_IDLE_TIMEOUT_MS ||
      session.user.status !== UserStatus.ACTIVE ||
      session.user.emailVerifiedAt === null ||
      session.user.approvedAt === null
    ) {
      throw this.createUnauthorizedException();
    }

    const activityThreshold = new Date(
      now.getTime() - SESSION_ACTIVITY_UPDATE_INTERVAL_MS,
    );

    if (session.lastActivityAt.getTime() <= activityThreshold.getTime()) {
      await this.sessionRepository
        .createQueryBuilder()
        .update(Session)
        .set({ lastActivityAt: now })
        .where('id = :sessionId', { sessionId: session.id })
        .andWhere('revoked_at IS NULL')
        .andWhere('expires_at > :now', { now })
        .andWhere('last_activity_at <= :activityThreshold', {
          activityThreshold,
        })
        .execute();
    }

    request.user = {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role,
      status: session.user.status,
      departmentId: session.user.departmentId,
      sessionId: session.id,
    };

    return true;
  }

  private extractBearerToken(request: AuthenticatedRequest): string | null {
    const header = request.headers.authorization;

    if (typeof header !== 'string') {
      return null;
    }

    const [scheme, token, ...rest] = header.trim().split(/\s+/);

    if (
      !scheme ||
      scheme.toLowerCase() !== 'bearer' ||
      !token ||
      rest.length > 0 ||
      !SESSION_TOKEN_PATTERN.test(token)
    ) {
      return null;
    }

    return token;
  }

  private createUnauthorizedException(): ApiException {
    return new ApiException(HttpStatus.UNAUTHORIZED, {
      code: 'UNAUTHORIZED',
      title: 'Wymagane uwierzytelnienie',
      detail: 'Wymagane jest ważne uwierzytelnienie.',
    });
  }
}
