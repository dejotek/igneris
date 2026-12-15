import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { UserRole } from '@igneris/contracts';
import type { UserListItemResponse } from '@igneris/contracts';
import { ProblemDetailsDto } from '../../common/dto/problem-details.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UserIdParamDto } from './dto/user-id-param.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@ApiExtraModels(ProblemDetailsDto)
@Roles(UserRole.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Lista kont użytkowników jednostki (z wyłączeniem PENDING)',
  })
  @ApiOkResponse({
    description: 'Lista kont użytkowników w jednostce administratora.',
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserListItemResponse[]> {
    return this.usersService.findManagedUsers(user.departmentId);
  }

  @Get('pending')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Lista potwierdzonych zgłoszeń oczekujących na akceptację',
  })
  @ApiOkResponse({
    description: 'Lista zgłoszeń PENDING z potwierdzonym adresem e-mail.',
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  findPending(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserListItemResponse[]> {
    return this.usersService.findPendingApplications(user.departmentId);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary: 'Akceptacja potwierdzonego zgłoszenia użytkownika',
  })
  @ApiNoContentResponse({ description: 'Zgłoszenie zostało zaakceptowane.' })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowy identyfikator UUID.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Nie znaleziono konta w jednostce administratora.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiConflictResponse({
    description: 'Niedozwolona zmiana statusu konta.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UserIdParamDto,
  ): Promise<void> {
    return this.usersService.approvePendingUser(
      { id: user.id, departmentId: user.departmentId },
      params.id,
    );
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary: 'Odrzucenie potwierdzonego zgłoszenia użytkownika',
  })
  @ApiNoContentResponse({ description: 'Zgłoszenie zostało odrzucone.' })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowy identyfikator UUID.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Nie znaleziono konta w jednostce administratora.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiConflictResponse({
    description: 'Niedozwolona zmiana statusu konta.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UserIdParamDto,
  ): Promise<void> {
    return this.usersService.rejectPendingUser(
      { id: user.id, departmentId: user.departmentId },
      params.id,
    );
  }

  @Post(':id/block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary: 'Zablokowanie aktywnego konta i unieważnienie jego sesji',
  })
  @ApiNoContentResponse({ description: 'Konto zostało zablokowane.' })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowy identyfikator UUID.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Nie znaleziono konta w jednostce administratora.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiConflictResponse({
    description:
      'Niedozwolona zmiana statusu, próba blokady własnego konta lub ostatniego administratora.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  block(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UserIdParamDto,
  ): Promise<void> {
    return this.usersService.blockUser(
      { id: user.id, departmentId: user.departmentId },
      params.id,
    );
  }

  @Post(':id/unblock')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary:
      'Odblokowanie zablokowanego konta (bez przywracania starych sesji)',
  })
  @ApiNoContentResponse({ description: 'Konto zostało odblokowane.' })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowy identyfikator UUID.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Nie znaleziono konta w jednostce administratora.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiConflictResponse({
    description: 'Odblokować można wyłącznie zablokowane, zaakceptowane konto.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  unblock(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UserIdParamDto,
  ): Promise<void> {
    return this.usersService.unblockUser(
      { id: user.id, departmentId: user.departmentId },
      params.id,
    );
  }

  @Patch(':id/role')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary: 'Zmiana roli aktywnego konta w jednostce',
  })
  @ApiNoContentResponse({ description: 'Rola użytkownika została zmieniona.' })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowy identyfikator UUID lub rola.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego uwierzytelnienia.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Operacja dostępna wyłącznie dla roli ADMIN.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Nie znaleziono konta w jednostce administratora.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiConflictResponse({
    description:
      'Konto nie jest aktywne, próba zmiany własnej roli lub odebrania roli ostatniemu administratorowi.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  updateRole(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UserIdParamDto,
    @Body() dto: UpdateUserRoleDto,
  ): Promise<void> {
    return this.usersService.updateUserRole(
      { id: user.id, departmentId: user.departmentId },
      params.id,
      dto.role,
    );
  }
}
