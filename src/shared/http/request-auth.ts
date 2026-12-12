import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {AuthService} from '../../modules/session/auth-service.interface.js';
import {UserDocument} from '../../modules/user/user.model.js';
import {Component} from '../di/component.js';
import {HttpError} from './http-error.js';
import {Middleware} from './middleware/middleware.interface.js';

function getBearerToken(request: Request): string {
  const token = /^Bearer ([^\s,]+)$/i.exec(request.get('Authorization') ?? '')?.[1];
  if (!token) {
    throw new HttpError(StatusCodes.UNAUTHORIZED, 'Требуется действующий Bearer-токен');
  }
  return token;
}

export function getCurrentUser(response: Response): UserDocument | undefined {
  return response.locals.user as UserDocument | undefined;
}

export function requireCurrentUser(response: Response): UserDocument {
  const user = getCurrentUser(response);
  if (!user) {
    throw new HttpError(StatusCodes.UNAUTHORIZED, 'Требуется действующий Bearer-токен');
  }
  return user;
}

@injectable()
export class RequestAuth {
  constructor(@inject(Component.AuthService) private readonly auth: AuthService) {}

  public readonly optional: Middleware = {
    execute: async (request, response, next) => {
      if (request.get('Authorization') !== undefined) {
        response.locals.user = await this.auth.check(getBearerToken(request));
      }
      next();
    },
  };

  public readonly required: Middleware = {
    execute: async (request, response, next) => {
      const token = getBearerToken(request);
      response.locals.user = await this.auth.check(token);
      response.locals.token = token;
      next();
    },
  };

  public readonly anonymous: Middleware = {
    execute: async (request, _response, next) => {
      if (request.get('Authorization') !== undefined) {
        await this.auth.check(getBearerToken(request));
        throw new HttpError(StatusCodes.FORBIDDEN, 'Регистрация доступна только анонимным клиентам');
      }
      next();
    },
  };
}
