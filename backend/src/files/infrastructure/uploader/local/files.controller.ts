import { Req } from '@nestjs/common'
import type { RequestWithUser } from '../../../../utils/types/request-with-user.type'
import type { JwtPayloadType } from '../../../../auth/strategies/types/jwt-payload.type'
import {
  Controller,
  Get,
  Param,
  Post,
  Response,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiExcludeEndpoint,
  ApiTags,
} from '@nestjs/swagger'
import { AuthGuard } from '@nestjs/passport'
import { FilesLocalService } from './files.service'
import { FileResponseDto } from './dto/file-response.dto'
import type { Response as ExpressResponse } from 'express'

@ApiTags('Files')
@Controller({
  path: 'files',
  version: '1',
})
export class FilesLocalController {
  constructor(private readonly filesService: FilesLocalService) {}

  @ApiCreatedResponse({
    type: FileResponseDto,
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Req() req: RequestWithUser<JwtPayloadType>,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<FileResponseDto> {
    return this.filesService.create(file, Number(req.user.id))
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':path')
  @ApiExcludeEndpoint()
  async download(
    @Req() req: RequestWithUser<JwtPayloadType>,
    @Param('path') path: string,
    @Response() response: ExpressResponse,
  ) {
    await this.filesService.ensureOwner(path, Number(req.user.id))
    response.setHeader('Cache-Control', 'private, no-store')
    return response.sendFile(path, { root: './files' })
  }
}
