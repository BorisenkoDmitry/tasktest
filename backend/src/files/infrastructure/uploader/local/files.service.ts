import { DataSource } from 'typeorm'
import { NotFoundException } from '@nestjs/common'
import { readFile, unlink } from 'node:fs/promises'
import { HttpStatus, Injectable, UnprocessableEntityException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { FileRepository } from '../../persistence/file.repository'
import { AllConfigType } from '../../../../config/config.type'
import { FileType } from '../../../domain/file'

@Injectable()
export class FilesLocalService {
  constructor(
    private readonly configService: ConfigService<AllConfigType>,
    private readonly db: DataSource,
    private readonly fileRepository: FileRepository,
  ) {}

  async ensureOwner(filename: string, owner: number) {
    const path =
      '/' +
      this.configService.getOrThrow('app.apiPrefix', { infer: true }) +
      '/v1/files/' +
      filename
    const [file] = await this.db.query('SELECT id FROM file WHERE "ownerId"=$1 AND path=$2', [
      owner,
      path,
    ])
    if (!file) throw new NotFoundException()
  }

  async create(file: Express.Multer.File, ownerId: number): Promise<{ file: FileType }> {
    if (!file) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        errors: {
          file: 'selectFile',
        },
      })
    }

    const bytes = await readFile(file.path)
    const valid =
      bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      /^GIF8[79]a/.test(bytes.toString('ascii', 0, 6))
    if (!valid) {
      await unlink(file.path)
      throw new UnprocessableEntityException({ errors: { file: 'cantUploadFileType' } })
    }
    return {
      file: await this.fileRepository.create({
        ownerId,
        path: `/${this.configService.get('app.apiPrefix', {
          infer: true,
        })}/v1/${file.path}`,
      }),
    }
  }
}
