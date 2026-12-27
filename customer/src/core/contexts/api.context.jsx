import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { useProductModule } from "@/modules/product";
import { useCategoryModule } from "@/modules/category";
import { useCartModule } from "@/modules/cart";
import { useWishlistModule } from "@/modules/wishlist";
import { useOrderModule } from "@/modules/order";
import { useUserModule } from "@/modules/user";
import { usePaymentModule } from "@/modules/payment";
import { useLocationModule } from "@/modules/location";
import { useSettingModule } from "@/modules/setting";
import { useHomeModule } from "@/modules/home";
import { useReviewModule } from "@/modules/review";

const ApiContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useApi = () => {
  const ctx = useContext(ApiContext);
  if (!ctx) {
    throw new Error("ApiContext must be used inside <ApiProvider>");
  }
  return ctx;
};

export const ApiProvider = ({ children }) => {
  const exportedRef = useRef({});
  const exported = exportedRef.current;

  const productModule = useProductModule(exported);
  const categoryModule = useCategoryModule(exported);
  const cartModule = useCartModule(exported);
  const wishlistModule = useWishlistModule(exported);
  const orderModule = useOrderModule(exported);
  const userModule = useUserModule(exported);
  const paymentModule = usePaymentModule(exported);
  const locationModule = useLocationModule(exported);
  const settingModule = useSettingModule(exported);
  const homeModule = useHomeModule(exported);
  const reviewModule = useReviewModule(exported);

  useEffect(() => {
    settingModule.fetchPublic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  Object.assign(exported, {
    // Singular aliases
    product: productModule,
    category: categoryModule,
    cart: cartModule,
    wishlist: wishlistModule,
    order: orderModule,
    user: userModule,
    payment: paymentModule,
    location: locationModule,
    setting: settingModule,
    home: homeModule,
    review: reviewModule,

    // Plural aliases
    products: productModule,
    categories: categoryModule,
    orders: orderModule,
    users: userModule,
    payments: paymentModule,
    locations: locationModule,
    settings: settingModule,
    reviews: reviewModule,
  });

  const value = useMemo(
    () => ({
      ...exported,
      productModule,
      categoryModule,
      cartModule,
      wishlistModule,
      orderModule,
      userModule,
      paymentModule,
      locationModule,
      settingModule,
      homeModule,
      reviewModule,
    }),
    [
      exported,
      productModule,
      categoryModule,
      cartModule,
      wishlistModule,
      orderModule,
      userModule,
      paymentModule,
      locationModule,
      settingModule,
      homeModule,
      reviewModule,
    ]
  );

  return (
    <ApiContext.Provider value={value}>
      {children}
    </ApiContext.Provider>
  );
};
