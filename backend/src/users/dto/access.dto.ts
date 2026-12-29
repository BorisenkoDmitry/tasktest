import { IsIn } from 'class-validator'
import { StatusEnum } from '../../statuses/statuses.enum'

export class AccessDto {
  @IsIn([StatusEnum.active, StatusEnum.blocked])
  status: number
}
