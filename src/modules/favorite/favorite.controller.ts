import {Request, Response} from 'express';
import {inject, injectable} from 'inversify';
import {Component} from '../../shared/di/component.js';
import {Controller} from '../../shared/http/controller.js';
import {RequireDocument} from '../../shared/http/middleware/require-document.js';
import {ValidateObjectId} from '../../shared/http/middleware/validate-object-id.js';
import {OfferService} from '../offer/offer-service.interface.js';
import {RequestAuth} from '../../shared/http/request-auth.js';
import {toOfferResponse, toOfferSummaries} from '../offer/offer.response.js';
import {FavoriteService} from './favorite-service.interface.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(Component.FavoriteService) private readonly favorites: FavoriteService,
    @inject(Component.OfferService) offers: OfferService,
    @inject(Component.RequestAuth) private readonly auth: RequestAuth,
  ) {
    super('/offers');
    const offerId = new ValidateObjectId('offerId');
    const offerExists = new RequireDocument(offers, 'offerId', 'Предложение не найдено');
    this.addRoute({path: '/favorites', method: 'get', handler: this.index});
    this.addRoute({path: '/:offerId/favorite', method: 'put', middleware: [offerId, offerExists], handler: this.create});
    this.addRoute({path: '/:offerId/favorite', method: 'delete', middleware: [offerId, offerExists], handler: this.delete});
  }

  private async index(request: Request, response: Response): Promise<void> {
    const user = await this.auth.optionalUser(request);
    this.ok(response, toOfferSummaries(user ? await this.favorites.findByUserId(user.id) : []));
  }

  private async create(request: Request, response: Response): Promise<void> {
    const user = await this.auth.actor(request, response);
    const offer = await this.favorites.add({userId: user.id, offerId: request.params.offerId});
    this.ok(response, toOfferResponse(offer, request));
  }

  private async delete(request: Request, response: Response): Promise<void> {
    const user = await this.auth.actor(request, response);
    const offer = await this.favorites.remove(user.id, request.params.offerId);
    this.ok(response, toOfferResponse(offer, request));
  }
}
