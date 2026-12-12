import { configureStore } from '@reduxjs/toolkit';

import { createAPI } from '../api';
import { rootReducer } from './root-reducer';
import { fetchOffers, fetchFavoriteOffers, fetchUserStatus } from './action';
import { router } from '../components/app/app';

const api = createAPI();
const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    thunk: {
      extraArgument: {
        api,
        navigate: (path: string) => router.navigate(path)
      },
    },
  }),
});

async function loadInitialData() {
  const session = await store.dispatch(fetchUserStatus());
  void store.dispatch(fetchOffers());
  if (fetchUserStatus.fulfilled.match(session)) {
    void store.dispatch(fetchFavoriteOffers());
  }
}

void loadInitialData();

export default store;
