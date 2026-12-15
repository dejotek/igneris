import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { Department } from './entities/department.entity.js';

export interface CreateDepartmentInput {
  name: string;
  address?: string | null;
}

export interface DepartmentSummary {
  id: string;
  name: string;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const MAX_DEPARTMENT_FIELD_LENGTH = 255;

function toDepartmentSummary(department: Department): DepartmentSummary {
  return {
    id: department.id,
    name: department.name,
    address: department.address,
    createdAt: department.createdAt,
    updatedAt: department.updatedAt,
  };
}

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
  ) {}

  async findAll(): Promise<DepartmentSummary[]> {
    const departments = await this.departmentRepository.find({
      order: {
        createdAt: 'ASC',
        id: 'ASC',
      },
    });

    return departments.map(toDepartmentSummary);
  }

  async create(
    input: CreateDepartmentInput,
    manager?: EntityManager,
  ): Promise<DepartmentSummary> {
    const name = input.name.trim();

    if (name.length === 0 || name.length > MAX_DEPARTMENT_FIELD_LENGTH) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_DEPARTMENT',
        title: 'Błąd walidacji',
        detail: `Nazwa jednostki musi zawierać od 1 do ${MAX_DEPARTMENT_FIELD_LENGTH} znaków.`,
      });
    }

    const trimmedAddress = input.address?.trim() ?? '';
    const address = trimmedAddress.length > 0 ? trimmedAddress : null;

    if (address && address.length > MAX_DEPARTMENT_FIELD_LENGTH) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_DEPARTMENT',
        title: 'Błąd walidacji',
        detail: `Adres jednostki może zawierać maksymalnie ${MAX_DEPARTMENT_FIELD_LENGTH} znaków.`,
      });
    }

    const repository = manager
      ? manager.getRepository(Department)
      : this.departmentRepository;

    const department = repository.create({
      name,
      address,
    });

    const saved = await repository.save(department);

    return toDepartmentSummary(saved);
  }
}
