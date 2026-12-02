import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { AccountStatus } from '../../../domain/model/account-status.enum.js';
import { Role } from '../../../domain/model/role.enum.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class ListAccountsQueryDto {
  // Prénom ou nom, recherche partielle sans accents
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsEnum(AccountStatus)
  status?: AccountStatus;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  // Numéro de page, à partir de 1
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  // Nombre de résultats par page, 100 au plus
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size?: number;

  // createdAt ou lastName, suivi de ,asc ou ,desc
  @IsOptional()
  @Matches(/^(createdAt|lastName),(asc|desc)$/)
  sort?: string;
}
