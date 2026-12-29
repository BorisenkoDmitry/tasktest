import { BadRequestException } from '@nestjs/common'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsArray,
  IsInt,
  Min,
  Max,
  IsIn,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator'
import { Transform, Type, plainToInstance } from 'class-transformer'
import { User } from '../domain/user'
import { RoleDto } from '../../roles/dto/role.dto'

function parseQuery(value: string) {
  try {
    return JSON.parse(value)
  } catch {
    throw new BadRequestException('Invalid query')
  }
}
export class FilterUserDto {
  @ApiPropertyOptional({ type: RoleDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => RoleDto)
  roles?: RoleDto[] | null
}

export class SortUserDto {
  @ApiProperty()
  @Type(() => String)
  @IsString()
  @IsIn(['id', 'email', 'firstName', 'lastName', 'createdAt'])
  orderBy: keyof User

  @ApiProperty()
  @IsString()
  @IsIn(['ASC', 'DESC'])
  order: string
}

export class QueryUserDto {
  @ApiPropertyOptional()
  @Transform(({ value }) => (value ? Number(value) : 1))
  @IsInt()
  @Min(1)
  @Max(100000)
  @IsOptional()
  page?: number

  @ApiPropertyOptional()
  @Transform(({ value }) => (value ? Number(value) : 10))
  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  limit?: number

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }) => (value ? plainToInstance(FilterUserDto, parseQuery(value)) : undefined))
  @ValidateNested()
  @Type(() => FilterUserDto)
  filters?: FilterUserDto | null

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }) => {
    return value ? plainToInstance(SortUserDto, parseQuery(value)) : undefined
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SortUserDto)
  sort?: SortUserDto[] | null
}
