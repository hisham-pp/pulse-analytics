import { configureStore } from "@reduxjs/toolkit";
import { analyticsApi } from "./services/analyticsApi";

export function makeStore() {
  return configureStore({
    reducer: {
      [analyticsApi.reducerPath]: analyticsApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(analyticsApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
