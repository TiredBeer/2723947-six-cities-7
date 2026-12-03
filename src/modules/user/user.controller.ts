import {Request, Response} from 'express';
import {inject, injectable} from 'inversify';
import {Config} from '../../shared/config/config.interface.js';
import {Component} from '../../shared/di/component.js';
import {Controller} from '../../shared/http/controller.js';
import {ValidateDto} from '../../shared/http/middleware/validate-dto.js';
import {requireDocumentResult} from '../../shared/http/middleware/require-document.js';
import {Logger} from '../../shared/logger/logger.interface.js';
import {AvatarUpload} from './avatar-upload.js';
import {RequestAuth, requireCurrentUser} from '../../shared/http/request-auth.js';
import {AuthService} from '../session/auth-service.interface.js';
import {LoginDto} from '../session/dto/login.dto.js';
import {CreateUserDto} from './dto/create-user.dto.js';
import {RegistrationBodyDto} from './dto/registration-body.dto.js';
import {UserService} from './user-service.interface.js';
import {toUserResponse, UserResponse} from './user.response.js';

type SessionResponse = {token: string; user: UserResponse};

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(Component.UserService) private readonly users: UserService,
    @inject(Component.AuthService) private readonly auth: AuthService,
    @inject(Component.RequestAuth) requestAuth: RequestAuth,
    @inject(Component.Config) config: Config,
    @inject(Component.Logger) logger: Logger,
  ) {
    super('/users');
    const upload = new AvatarUpload(config.get('UPLOAD_DIRECTORY'), logger);
    this.addRoute({path: '/', method: 'post', middleware: [upload.parse, new ValidateDto(RegistrationBodyDto), requestAuth.anonymous, upload.save(false)], handler: this.create});
    this.addRoute({
      path: '/avatar',
      method: 'post',
      middleware: [requestAuth.required, upload.parse, upload.save(true)],
      handler: this.updateAvatar,
    });
    this.addRoute({path: '/login', method: 'post', middleware: [new ValidateDto(LoginDto)], handler: this.login});
    this.addRoute({path: '/login', method: 'get', middleware: [requestAuth.required], handler: this.check});
    this.addRoute({path: '/login', method: 'delete', middleware: [requestAuth.required], handler: this.logout});
  }

  private async create(request: Request, response: Response): Promise<void> {
    const {name, email, type, password} = request.body as RegistrationBodyDto;

    const dto: CreateUserDto = {name, email, type, password, avatarPath: request.file?.filename};
    this.created(response, toUserResponse(await this.users.create(dto), request));
  }

  private async updateAvatar(request: Request, response: Response): Promise<void> {
    const user = await this.users.updateById(requireCurrentUser(response).id, {avatarPath: request.file?.filename});
    this.ok(response, toUserResponse(requireDocumentResult(user, 'Пользователь не найден'), request));
  }

  private async login(request: Request, response: Response): Promise<void> {
    const {email, password} = request.body as LoginDto;
    const result = await this.auth.login({email, password});
    const body: SessionResponse = {token: result.token, user: toUserResponse(result.user, request)};
    this.ok(response, body);
  }

  private async check(request: Request, response: Response): Promise<void> {
    this.ok(response, toUserResponse(requireCurrentUser(response), request));
  }

  private async logout(_request: Request, response: Response): Promise<void> {
    await this.auth.logout(response.locals.token as string);
    this.noContent(response);
  }
}
