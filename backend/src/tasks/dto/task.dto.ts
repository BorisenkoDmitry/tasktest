import { IsBoolean, IsIn, IsString, MaxLength, Matches, ValidateIf } from 'class-validator'
export class TaskDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(700)
  text: string
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(120)
  assignee: string | null
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(120)
  deadline: string | null
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['todo', 'doing', 'done'])
  status?: 'todo' | 'doing' | 'done'
}
export class TaskStateDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  done?: boolean
  @ValidateIf((o) => typeof o.done !== 'boolean' || o.status !== undefined)
  @IsIn(['todo', 'doing', 'done'])
  status?: 'todo' | 'doing' | 'done'
}
export class CommentDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(2000)
  body: string
}
