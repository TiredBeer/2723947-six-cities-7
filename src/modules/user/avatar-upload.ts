import {mkdir, unlink, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {StatusCodes} from 'http-status-codes';
import {extension} from 'mime-types';
import multer from 'multer';
import {nanoid} from 'nanoid';
import {HttpError} from '../../shared/http/http-error.js';
import {Middleware} from '../../shared/http/middleware/middleware.interface.js';
import {Logger} from '../../shared/logger/logger.interface.js';

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const SIGNATURES = {
  'image/png': Buffer.from('89504e470d0a1a0a', 'hex'),
  'image/jpeg': Buffer.from('ffd8ff', 'hex'),
};

const parseAvatar = multer({limits: {fileSize: MAX_AVATAR_SIZE, files: 1, fields: 4}}).single('avatar');

function isAvatarType(value: string): value is keyof typeof SIGNATURES {
  return value === 'image/png' || value === 'image/jpeg';
}

export class AvatarUpload {
  constructor(private readonly directory: string, private readonly logger: Logger) {}

  public readonly parse: Middleware = {
    execute(request, response, next) {
      if (!request.is('multipart/form-data')) {
        next(new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Ожидается multipart/form-data'));
        return;
      }
      parseAvatar(request, response, (error?: unknown) => {
        if (error && !(error instanceof multer.MulterError)) {
          next(new HttpError(StatusCodes.BAD_REQUEST, 'Некорректное multipart/form-data'));
          return;
        }
        next(error);
      });
    },
  };

  public save(required: boolean): Middleware {
    return {
      execute: async (request, response, next) => {
        const file = request.file;
        if (!file) {
          if (required) {
            throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте файл в поле avatar');
          }
          next();
          return;
        }

        const suffix = extension(file.mimetype);
        if (!isAvatarType(file.mimetype) || !suffix) {
          throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Для аватара разрешены JPG и PNG');
        }
        const signature = SIGNATURES[file.mimetype];
        if (!file.buffer.subarray(0, signature.length).equals(signature)) {
          throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Ожидается изображение JPG или PNG');
        }

        const filename = `${nanoid()}.${suffix === 'jpeg' ? 'jpg' : suffix}`;
        const path = join(this.directory, filename);
        await mkdir(this.directory, {recursive: true});
        await writeFile(path, file.buffer, {flag: 'wx'});
        file.filename = filename;
        response.once('finish', () => {
          if (response.statusCode >= 400) {
            unlink(path).catch(() => this.logger.warn('Не удалось удалить несохранённый аватар'));
          }
        });
        next();
      },
    };
  }
}
