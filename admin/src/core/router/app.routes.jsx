// app.routes.tsx

import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "@/components/global/layout.jsx";
import { adminRoutes } from "./routes";
import ProtectedRoute from "./protected.route";
import { getRelativePath } from "../utils/helper.utils";
import PublicRoute from "./public.route";
import AppLoader from "@/components/global/loader";

const Login = lazy(() => import("@/pages/login/login"));
const InsiderNotFound = lazy(() => import("@/components/global/app404"));
const PublicNotFound = lazy(() => import("@/components/global/notfound"));

export default function AppRoutes() {
  return (
    <Suspense fallback={<AppLoader />}>
      <Routes>
      <Route
        path={`/${adminRoutes.role}/*`}
        element={<Layout routes={adminRoutes.routes} logoutComponent={adminRoutes.logout} />}
      >
        {adminRoutes.routes.map((route, index) => {
          const basePath = `/${adminRoutes.role}`;
          const isIndex = route.path === basePath || route.path === `${basePath}/`;
          return (
            <Route
              key={index}
              {...(isIndex ? { index: true } : { path: getRelativePath(route.path, basePath) })}
              element={
                <ProtectedRoute allowedRoles={[adminRoutes.role]}>
                  {route.element}
                </ProtectedRoute>
              }
            />
          );
        })}
        <Route path="*" element={<InsiderNotFound />} />
      </Route>

      <Route path="/" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="*" element={<PublicNotFound />} />
      </Routes>
    </Suspense>
  );
}