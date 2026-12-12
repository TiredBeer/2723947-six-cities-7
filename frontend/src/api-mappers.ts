import { CityLocation } from './const';
import { CityName, Comment, NewOffer, Offer, OfferSummary, User } from './types/types';

export type ApiUser = Omit<User, 'avatarUrl'> & { id: string; avatarPath: string };

export type ApiOfferSummary = Pick<OfferSummary, 'id' | 'price' | 'rating' | 'title' |
  'isPremium' | 'isFavorite' | 'previewImage'> & { city: CityName; housingType: Offer['type'] };

export type ApiOffer = ApiOfferSummary & Pick<Offer, 'bedrooms' | 'description' | 'images' | 'maxAdults'> & {
  author: ApiUser;
  coordinates: Offer['location'];
  amenities: string[];
};

export type ApiComment = Pick<Comment, 'id' | 'rating'> & {
  text: string;
  publicationDate: string;
  author: ApiUser;
};

function mapUser({ avatarPath, ...user }: ApiUser): User {
  return {...user, avatarUrl: avatarPath};
}

export function mapOfferSummary({ city, housingType, ...offer }: ApiOfferSummary): OfferSummary {
  return {...offer, city: {name: city, location: CityLocation[city]}, type: housingType};
}

export function mapOffer({ author, coordinates, amenities, ...offer }: ApiOffer): Offer {
  return {
    ...offer,
    ...mapOfferSummary(offer),
    host: mapUser(author),
    location: coordinates,
    goods: amenities,
  };
}

export function mapComment({ text, publicationDate, author, ...comment }: ApiComment): Comment {
  return {...comment, comment: text, date: publicationDate, user: mapUser(author)};
}

export function toOfferPayload(offer: NewOffer) {
  const { title, description, city, previewImage, isPremium, type, bedrooms, maxAdults, price, goods, location, images } = offer;
  return {title, description, city: city.name, previewImage, isPremium, housingType: type,
    bedrooms, maxAdults, price, amenities: goods, coordinates: location, images};
}
