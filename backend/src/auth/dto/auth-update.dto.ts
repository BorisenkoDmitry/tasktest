import { ApiPropertyOptional } from '@nestjs/swagger'
import {
  ValidateNested,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  MinLength,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator'
import { FileDto } from '../../files/dto/file.dto'
import { Transform, Type } from 'class-transformer'
import { lowerCaseTransformer } from '../../utils/transformers/lower-case.transformer'

export class AuthUpdateDto {
  @ApiPropertyOptional({ type: () => FileDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => FileDto)
  photo?: FileDto | null

  @ApiPropertyOptional({ example: 'John' })
  @IsOptional()
  @IsNotEmpty({ message: 'mustBeNotEmpty' })
  @IsString()
  @MaxLength(60)
  @Matches(/\S/)
  firstName?: string

  @ApiPropertyOptional({ example: 'Doe' })
  @IsOptional()
  @IsNotEmpty({ message: 'mustBeNotEmpty' })
  @IsString()
  @MaxLength(60)
  @Matches(/\S/)
  lastName?: string

  @ApiPropertyOptional({ example: 'new.email@example.com' })
  @IsOptional()
  @IsNotEmpty()
  @IsEmail()
  @Transform(lowerCaseTransformer)
  email?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  password?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsNotEmpty({ message: 'mustBeNotEmpty' })
  @IsString()
  @MaxLength(64)
  oldPassword?: string
}
