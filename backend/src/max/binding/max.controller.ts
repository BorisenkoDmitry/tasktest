import { Controller, UseGuards, Body, Get, Post, Delete, Header } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { Matches, IsString, MaxLength } from 'class-validator'
import { Owner } from '../../meetings/meeting-owner'
import { BindingService } from './binding.service'
class ConnectDto {
  @IsString()
  @Matches(/^\S+$/)
  @MaxLength(1024)
  token: string
  @IsString()
  @MaxLength(80)
  @Matches(/^[A-Za-z_+/-]+[0-9]*$/)
  zone: string
}
@Controller({ path: 'max', version: '1' })
@UseGuards(AuthGuard('jwt'))
export class MaxController {
  constructor(private binding: BindingService) {}
  @Get() status(@Owner() owner: number) {
    return this.binding.status(owner)
  }
  @Post() connect(@Owner() owner: number, @Body() dto: ConnectDto) {
    return this.binding.connect(owner, dto.token, dto.zone)
  }
  @Header('Cache-Control', 'no-store')
  @Post('code')
  code(@Owner() owner: number) {
    return this.binding.issue(owner)
  }
  @Delete() remove(@Owner() owner: number) {
    return this.binding.disconnect(owner)
  }
}
