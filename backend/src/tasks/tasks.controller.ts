import { Get, Body, Controller, Param, Patch, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common'
import { WorkspaceGuard } from '../max/mini/workspace.guard'
import { Owner } from '../meetings/meeting-owner'
import { CommentDto, TaskDto, TaskStateDto } from './dto/task.dto'
import { TasksService } from './tasks.service'

@Controller({ path: 'tasks', version: '1' })
@UseGuards(WorkspaceGuard)
export class TasksController {
  constructor(private readonly service: TasksService) {}
  @Get() list(@Owner() owner: number) {
    return this.service.list(owner)
  }
  @Get(':id/comments') comments(@Owner() owner: number, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.comments(owner, id)
  }
  @Post(':id/comments') addComment(
    @Owner() owner: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CommentDto,
  ) {
    return this.service.comment(owner, id, dto.body)
  }
  @Post('result/:resultId') create(
    @Owner() owner: number,
    @Param('resultId', ParseUUIDPipe) result: string,
    @Body() dto: TaskDto,
  ) {
    return this.service.create(owner, result, dto)
  }
  @Patch(':id') edit(
    @Owner() owner: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TaskDto,
  ) {
    return this.service.update(owner, id, dto)
  }
  @Patch(':id/state') toggle(
    @Owner() owner: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TaskStateDto,
  ) {
    return this.service.setStatus(owner, id, dto.status ?? (dto.done ? 'done' : 'todo'))
  }
}
