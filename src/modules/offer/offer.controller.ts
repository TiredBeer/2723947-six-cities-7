import {Request, Response} from 'express';
import {inject, injectable} from 'inversify';
import {Component} from '../../shared/di/component.js';
import {Controller} from '../../shared/http/controller.js';
import {ValidateDto} from '../../shared/http/middleware/validate-dto.js';
import {RequireDocument, requireDocumentResult} from '../../shared/http/middleware/require-document.js';
import {ValidateObjectId} from '../../shared/http/middleware/validate-object-id.js';
import {getCurrentUser, RequestAuth, requireCurrentUser} from '../../shared/http/request-auth.js';
import {OfferBodyDto, toOfferUpdate} from './dto/offer-body.dto.js';
import {OfferListQuery, PremiumOfferQuery} from './dto/offer-query.dto.js';
import {OfferService} from './offer-service.interface.js';
import {toOfferResponse, toOfferSummaries} from './offer.response.js';

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferService,
    @inject(Component.RequestAuth) auth: RequestAuth,
  ) {
    super('/offers');
    const offerId = new ValidateObjectId('offerId');
    const offerExists = new RequireDocument(offers, 'offerId', 'Предложение не найдено');
    this.addRoute({path: '/', method: 'get', middleware: [new ValidateDto(OfferListQuery, 'query'), auth.optional], handler: this.index});
    this.addRoute({path: '/', method: 'post', middleware: [new ValidateDto(OfferBodyDto), auth.required], handler: this.create});
    this.addRoute({path: '/premium', method: 'get', middleware: [new ValidateDto(PremiumOfferQuery, 'query'), auth.optional], handler: this.premium});
    this.addRoute({path: '/:offerId', method: 'get', middleware: [offerId, auth.optional, offerExists], handler: this.show});
    this.addRoute({path: '/:offerId', method: 'patch', middleware: [offerId, new ValidateDto(OfferBodyDto, 'body', true), auth.required, offerExists], handler: this.update});
    this.addRoute({path: '/:offerId', method: 'delete', middleware: [offerId, auth.required, offerExists], handler: this.delete});
  }

  private async index(request: Request, response: Response): Promise<void> {
    const user = getCurrentUser(response);
    const {limit} = request.query as OfferListQuery;
    this.ok(response, toOfferSummaries(await this.offers.find(limit, user?.id)));
  }

  private async premium(request: Request, response: Response): Promise<void> {
    const user = getCurrentUser(response);
    const {city} = request.query as unknown as PremiumOfferQuery;
    this.ok(response, toOfferSummaries(await this.offers.findPremium(city, user?.id)));
  }

  private async show(request: Request, response: Response): Promise<void> {
    const user = getCurrentUser(response);
    const offer = await this.offers.findById(request.params.offerId, user?.id);
    this.ok(response, toOfferResponse(requireDocumentResult(offer, 'Предложение не найдено'), request));
  }

  private async create(request: Request, response: Response): Promise<void> {
    const user = requireCurrentUser(response);
    const {publicationDate, ...body} = request.body as OfferBodyDto;
    const offer = await this.offers.create({...body, publicationDate: new Date(publicationDate), authorId: user.id});
    this.created(response, toOfferResponse(offer, request));
  }

  private async update(request: Request, response: Response): Promise<void> {
    const user = requireCurrentUser(response);
    const dto = toOfferUpdate(request.body as Partial<OfferBodyDto>);
    const offer = await this.offers.updateById(request.params.offerId, dto, user.id);
    this.ok(response, toOfferResponse(requireDocumentResult(offer, 'Предложение не найдено'), request));
  }

  private async delete(request: Request, response: Response): Promise<void> {
    requireDocumentResult(await this.offers.deleteById(request.params.offerId, requireCurrentUser(response).id), 'Предложение не найдено');
    this.noContent(response);
  }
}
