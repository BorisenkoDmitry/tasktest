import {
  Controller,
  Get,
  UseGuards,
  Query,
  HttpStatus,
  HttpCode,
  SerializeOptions,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Roles } from '../roles/roles.decorator'
import { RoleEnum } from '../roles/roles.enum'
import { AuthGuard } from '@nestjs/passport'

import {
  InfinityPaginationResponse,
  InfinityPaginationResponseDto,
} from '../utils/dto/infinity-pagination-response.dto'
import { QueryUserDto } from './dto/query-user.dto'
import { User } from './domain/user'
import { UsersService } from './users.service'
import { RolesGuard } from '../roles/roles.guard'
import { infinityPagination } from '../utils/infinity-pagination'

@ApiBearerAuth()
@Roles(RoleEnum.admin)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('Users')
@Controller({
  path: 'users',
  version: '1',
})
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOkResponse({
    type: InfinityPaginationResponse(User),
  })
  @SerializeOptions({
    groups: ['admin'],
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(@Query() query: QueryUserDto): Promise<InfinityPaginationResponseDto<User>> {
    const page = query?.page ?? 1
    const limit = query?.limit ?? 10

    return infinityPagination(
      await this.usersService.findManyWithPagination({
        filterOptions: query?.filters,
        sortOptions: query?.sort ?? [{ orderBy: 'id', order: 'ASC' }],
        paginationOptions: {
          page,
          limit,
        },
      }),
      { page, limit },
    )
  }
}
