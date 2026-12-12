import {RequestHandler} from 'express';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from '../http-error.js';
import {Middleware} from './middleware.interface.js';

export interface DocumentLookup {
  exists(id: string): Promise<boolean>;
}

export function requireDocumentResult<T>(document: T | null | false, message: string): T {
  if (document === null || document === false) {
    throw new HttpError(StatusCodes.NOT_FOUND, message);
  }
  return document;
}

export class RequireDocument implements Middleware {
  constructor(
    private readonly service: DocumentLookup,
    private readonly parameter: string,
    private readonly message: string,
  ) {}

  public readonly execute: RequestHandler = async (request, _response, next) => {
    requireDocumentResult(await this.service.exists(request.params[this.parameter]), this.message);
    next();
  };
}
