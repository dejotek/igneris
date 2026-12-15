import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@igneris/contracts';
import { IsEnum } from 'class-validator';

export class UpdateUserRoleDto {
  @ApiProperty({
    enum: UserRole,
    example: UserRole.SUPERVISOR,
    description: 'Nowa rola użytkownika w jednostce.',
  })
  @IsEnum(UserRole)
  role!: UserRole;
}
