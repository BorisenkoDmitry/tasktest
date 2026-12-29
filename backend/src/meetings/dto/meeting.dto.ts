import { IsDateString, NotContains, IsInt, IsString, MaxLength, Matches, Min, ValidateIf } from 'class-validator'
export class CreateMeetingDto {
  @IsString()
  @MaxLength(50000)
  @Matches(/\S/)
  @NotContains('\0')
  transcript: string

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(150)
  @NotContains('\0')
  title?: string

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString({strict:true})
  @Matches(/^[1-9]\d{3}-\d{2}-\d{2}$/)
  meetingDate?: string
}
export class EditMeetingDto extends CreateMeetingDto {
  @IsInt() @Min(1) revision: number
}
export class SummarizeDto {
  @IsInt() @Min(1) revision: number
}
