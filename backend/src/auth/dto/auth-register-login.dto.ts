import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsNotEmpty, MinLength, IsString, MaxLength, Matches } from 'class-validator'
import { Transform } from 'class-transformer'
import { lowerCaseTransformer } from '../../utils/transformers/lower-case.transformer'

export class AuthRegisterLoginDto {
  @ApiProperty({ example: 'test1@example.com', type: String })
  @Transform(lowerCaseTransformer)
  @IsEmail()
  email: string

  @ApiProperty()
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  password: string

  @ApiProperty({ example: 'John' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(60)
  @Matches(/\S/)
  firstName: string

  @ApiProperty({ example: 'Doe' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(60)
  @Matches(/\S/)
  lastName: string
}
