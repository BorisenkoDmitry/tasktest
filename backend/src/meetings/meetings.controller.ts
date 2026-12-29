import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common'
import { WorkspaceGuard } from '../max/mini/workspace.guard'
import { Owner } from './meeting-owner'
import { CreateMeetingDto, EditMeetingDto, SummarizeDto } from './dto/meeting.dto'
import { MeetingsService } from './meetings.service'

@Controller({ path: 'meetings', version: '1' })
@UseGuards(WorkspaceGuard)
export class MeetingsController {
  constructor(private readonly service: MeetingsService) {}

  @Get() list(@Owner() owner: number) {
    return this.service.list(owner)
  }
  @Post() create(@Owner() owner: number, @Body() dto: CreateMeetingDto) {
    return this.service.create(owner, dto)
  }
  @Get('history') history(@Owner() owner: number) {
    return this.service.history(owner)
  }
  @Get('history/:id') version(@Owner() owner: number, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.version(owner, id)
  }
  @Get(':id') get(@Owner() owner: number, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(owner, id)
  }
  @Patch(':id') edit(
    @Owner() owner: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditMeetingDto,
  ) {
    return this.service.edit(owner, id, dto)
  }
  @Post(':id/generate')
  @HttpCode(200)
  generate(
    @Owner() owner: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SummarizeDto,
  ) {
    return this.service.generate(owner, id, dto.revision)
  }
}
