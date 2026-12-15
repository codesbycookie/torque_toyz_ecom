import { lazy } from "react";

const Login = lazy(() => import("@/pages/login/login"));
const Register = lazy(() => import("@/pages/register/register"));
const ForgotPassword = lazy(() => import("@/pages/forgot-password/forgot-password"));
const ProductDetail = lazy(() => import("@/pages/product-detail/product-detail"));
const Home = lazy(() => import("@/pages/home/home"));
const Product = lazy(() => import("@/pages/product/product"));
const Profile = lazy(() => import("@/pages/profile/profile"));
const Wishlist = lazy(() => import("@/pages/wishlist/wishlist"));
const Settings = lazy(() => import("@/pages/settings/settings"));
const Cart = lazy(() => import("@/pages/cart/cart"));
const Orders = lazy(() => import("@/pages/orders/orders"));
const OrderTracking = lazy(() => import("@/pages/order-tracking/order-tracking"));
const Checkout = lazy(() => import("@/pages/checkout/checkout"));
const NotFound = lazy(() => import("@/components/global/notfound"));

export const appRoutes = [
  {
    path: "/",
    element: <Home />,
    withLayout: true,
    isPublic: true,
  },
  {
    path: "/products/:slug",
    element: <ProductDetail />,
    withLayout: true,
  },
  {
    path: "/login",
    element: <Login />,
    withLayout: false,
    guestOnly: true,
  },
  {
    path: "/register",
    element: <Register />,
    withLayout: false,
    guestOnly: true,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
    withLayout: false,
    guestOnly: true,
  },
  {
    path: "/products",
    element: <Product />,
    withLayout: true,
  },
  {
    path: "/profile",
    element: <Profile />,
    withLayout: true,
  },
  {
    path: "/wishlist",
    element: <Wishlist />,
    withLayout: true,
  },
  {
    path: "/settings",
    element: <Settings />,
    withLayout: true,
  },
  {
    path: "/cart",
    element: <Cart />,
    withLayout: true,
  },
  {
    path: "/orders",
    element: <Orders />,
    withLayout: true,
  },
  {
    path: "/orders/:id",
    element: <OrderTracking />,
    withLayout: true,
  },
  {
    path: "/checkout",
    element: <Checkout />,
    withLayout: true,
  },
  {
    path: "/404",
    element: <NotFound />,
    withLayout: true,
    isPublic: true,
  },
];
