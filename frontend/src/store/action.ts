import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';
import type { UserAuth, Offer, OfferSummary, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer } from '../types/types';
import { ApiRoute, AppRoute, HttpCode } from '../const';
import { ApiComment, ApiOffer, ApiOfferSummary, ApiUser, mapComment, mapOffer, mapOfferSummary, toOfferPayload } from '../api-mappers';
import { Token } from '../utils';

type Extra = {
  api: AxiosInstance;
  navigate: (path: string) => Promise<void>;
};

export const Action = {
  FETCH_OFFERS: 'offers/fetch',
  FETCH_OFFER: 'offer/fetch',
  POST_OFFER: 'offer/post-offer',
  EDIT_OFFER: 'offer/edit-offer',
  DELETE_OFFER: 'offer/delete-offer',
  FETCH_FAVORITE_OFFERS: 'offers/fetch-favorite',
  FETCH_PREMIUM_OFFERS: 'offers/fetch-premium',
  FETCH_COMMENTS: 'offer/fetch-comments',
  POST_COMMENT: 'offer/post-comment',
  POST_FAVORITE: 'offer/post-favorite',
  DELETE_FAVORITE: 'offer/delete-favorite',
  LOGIN_USER: 'user/login',
  LOGOUT_USER: 'user/logout',
  FETCH_USER_STATUS: 'user/fetch-status',
  REGISTER_USER: 'user/register',
};

export const fetchOffers = createAsyncThunk<OfferSummary[], undefined, { extra: Extra }>(
  Action.FETCH_OFFERS,
  async (_, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<ApiOfferSummary[]>(ApiRoute.Offers);

    return data.map(mapOfferSummary);
  });

export const fetchFavoriteOffers = createAsyncThunk<OfferSummary[], undefined, { extra: Extra }>(
  Action.FETCH_FAVORITE_OFFERS,
  async (_, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<ApiOfferSummary[]>(ApiRoute.Favorite);

    return data.map(mapOfferSummary);
  });

export const fetchOffer = createAsyncThunk<Offer, Offer['id'], { extra: Extra }>(
  Action.FETCH_OFFER,
  async (id, { extra }) => {
    const { api, navigate } = extra;

    try {
      const { data } = await api.get<ApiOffer>(`${ApiRoute.Offers}/${id}`);

      return mapOffer(data);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NotFound) {
        await navigate(AppRoute.NotFound);
      }

      return Promise.reject(error);
    }
  });

export const postOffer = createAsyncThunk<Offer, NewOffer, { extra: Extra }>(
  Action.POST_OFFER,
  async (newOffer, { extra }) => {
    const { api, navigate } = extra;
    const { data } = await api.post<ApiOffer>(ApiRoute.Offers, {
      ...toOfferPayload(newOffer), publicationDate: new Date().toISOString(),
    });
    await navigate(`${AppRoute.Property}/${data.id}`);

    return mapOffer(data);
  });

export const editOffer = createAsyncThunk<Offer, Offer, { extra: Extra }>(
  Action.EDIT_OFFER,
  async (offer, { extra }) => {
    const { api, navigate } = extra;
    const { data } = await api.patch<ApiOffer>(`${ApiRoute.Offers}/${offer.id}`, toOfferPayload(offer));
    await navigate(`${AppRoute.Property}/${data.id}`);

    return mapOffer(data);
  });

export const deleteOffer = createAsyncThunk<void, string, { extra: Extra }>(
  Action.DELETE_OFFER,
  async (id, { extra, dispatch }) => {
    const { api, navigate } = extra;
    await api.delete(`${ApiRoute.Offers}/${id}`);
    void dispatch(fetchOffers());
    void dispatch(fetchFavoriteOffers());
    await navigate(AppRoute.Root);
  });

export const fetchPremiumOffers = createAsyncThunk<OfferSummary[], string, { extra: Extra }>(
  Action.FETCH_PREMIUM_OFFERS,
  async (cityName, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<ApiOfferSummary[]>(`${ApiRoute.Premium}?city=${cityName}`);

    return data.map(mapOfferSummary);
  });

export const fetchComments = createAsyncThunk<Comment[], Offer['id'], { extra: Extra }>(
  Action.FETCH_COMMENTS,
  async (id, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<ApiComment[]>(`${ApiRoute.Offers}/${id}${ApiRoute.Comments}`);

    return data.map(mapComment);
  });

export const fetchUserStatus = createAsyncThunk<UserAuth['email'], undefined, { extra: Extra }>(
  Action.FETCH_USER_STATUS,
  async (_, { extra }) => {
    const { api } = extra;

    try {
      if (!Token.get()) {
        throw new Error('No active session');
      }
      const { data } = await api.get<ApiUser>(ApiRoute.Login);

      return data.email;
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NoAuth) {
        Token.drop();
      }

      return Promise.reject(error);
    }
  });

export const loginUser = createAsyncThunk<UserAuth['email'], UserAuth, { extra: Extra }>(
  Action.LOGIN_USER,
  async ({ email, password }, { extra, dispatch }) => {
    const { api, navigate } = extra;
    const { data } = await api.post<{ user: ApiUser; token: string }>(ApiRoute.Login, { email, password });
    const { token } = data;

    Token.save(token);
    void dispatch(fetchOffers());
    void dispatch(fetchFavoriteOffers());
    await navigate(AppRoute.Root);

    return data.user.email;
  });

export const logoutUser = createAsyncThunk<void, undefined, { extra: Extra }>(
  Action.LOGOUT_USER,
  async (_, { extra, dispatch }) => {
    const { api } = extra;
    await api.delete(ApiRoute.Login);

    Token.drop();
    await dispatch(fetchOffers());
  });

export const registerUser = createAsyncThunk<void, UserRegister, { extra: Extra }>(
  Action.REGISTER_USER,
  async ({ email, password, name, avatar, type }, { extra }) => {
    const { api, navigate } = extra;
    const payload = new FormData();
    for (const [field, value] of Object.entries({email, password, name, type})) {
      payload.set(field, value);
    }
    if (avatar) {
      payload.set('avatar', avatar);
    }
    await api.post<ApiUser>(ApiRoute.Register, payload);
    await navigate(AppRoute.Login);
  });


export const postComment = createAsyncThunk<Comment, CommentAuth, { extra: Extra }>(
  Action.POST_COMMENT,
  async ({ id, comment, rating }, { extra, dispatch }) => {
    const { api } = extra;
    const { data } = await api.post<ApiComment>(`${ApiRoute.Offers}/${id}${ApiRoute.Comments}`, { text: comment, rating });
    void dispatch(fetchOffer(id));
    return mapComment(data);
  });

export const postFavorite = createAsyncThunk<
  Offer,
  FavoriteAuth,
  { extra: Extra }
>(Action.POST_FAVORITE, async (id, { extra }) => {
  const { api, navigate } = extra;

  try {
    const { data } = await api.put<ApiOffer>(
      `${ApiRoute.Offers}/${id}/favorite`
    );

    return mapOffer(data);
  } catch (error) {
    const axiosError = error as AxiosError;

    if (axiosError.response?.status === HttpCode.NoAuth) {
      await navigate(AppRoute.Login);
    }

    return Promise.reject(error);
  }
});

export const deleteFavorite = createAsyncThunk<
  Offer,
  FavoriteAuth,
  { extra: Extra }
>(Action.DELETE_FAVORITE, async (id, { extra }) => {
  const { api, navigate } = extra;

  try {
    const { data } = await api.delete<ApiOffer>(
      `${ApiRoute.Offers}/${id}/favorite`
    );

    return mapOffer(data);
  } catch (error) {
    const axiosError = error as AxiosError;

    if (axiosError.response?.status === HttpCode.NoAuth) {
      await navigate(AppRoute.Login);
    }

    return Promise.reject(error);
  }
});
