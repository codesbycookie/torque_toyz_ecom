import { Request, Response } from 'express';

import * as service from './product.services.ts';
import { CreateProductPayload, UpdateProductPayload } from '@typings/product.types.ts';
import { createStatusControllers } from '@core/constants/createstatuscontroller.constant.ts';
import sendResponse from '@core/constants/responsewrapper.constant.ts';
import { buildQuery } from '@core/constants/querybuilder.constant.ts';
import { wrapControllers } from '@core/constants/wrapcontroller.constant.ts';
import { AccessRequest, isAdminRole } from '@core/middlewares/access.middleware.ts';
import { appCache, CACHE_KEYS } from '@core/utils/cache.util.ts';

const productStatus = createStatusControllers(
  {
    remove: async (id: string) => {
      const res = await service.removeProduct(id);
      appCache.del(CACHE_KEYS.homePublic);
      return res;
    },
    setActiveStatus: async (id: string, active: boolean) => {
      const res = await service.setProductActiveStatus(id, active);
      appCache.del(CACHE_KEYS.homePublic);
      return res;
    },
    retrieve: async (id: string) => {
      const res = await service.retrieveProduct(id);
      appCache.del(CACHE_KEYS.homePublic);
      return res;
    },
  },
  'product'
);

const controllers = {
  createProduct: async (req: AccessRequest<{}, {}, CreateProductPayload>, res: Response) => {
    const product = await service.createProduct(req.body);
    appCache.del(CACHE_KEYS.homePublic);
    return sendResponse.created(res, 'Product', product);
  },

  getAllProducts: async (req: AccessRequest, res: Response) => {
    const queries = buildQuery(req);
    const result = await service.getAllProducts(queries, req.user?.role);
    res.setHeader(
      'Cache-Control',
      isAdminRole(req.user?.role) ? 'private, no-cache' : 'public, max-age=30, stale-while-revalidate=30'
    );
    return sendResponse.paginated(res, 'product', result);
  },

  getProductBySlug: async (req: AccessRequest<{ slug: string }>, res: Response) => {
    const { slug } = req.params;
    const product = await service.getProductBySlug(slug, req.user?.id);
    if (!product) return sendResponse.notFound(res, 'product');
    return sendResponse.fetched(res, 'product', product);
  },

  getProductById: async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const product = await service.getProductById(id);
    if (!product) return sendResponse.notFound(res, 'product');
    return sendResponse.fetched(res, 'product', product);
  },

  updateProduct: async (req: Request<{ id: string }, {}, UpdateProductPayload>, res: Response) => {
    const { id } = req.params;
    const product = await service.updateProduct(id, req.body);
    if (!product) return sendResponse.notFound(res, 'product');
    appCache.del(CACHE_KEYS.homePublic);
    return sendResponse.updated(res, 'product', product);
  },

  deleteProduct: productStatus.softDelete,
  setProductActiveStatus: productStatus.setActiveStatus,
  retrieveProduct: productStatus.retrieve,

  eraseProduct: async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const product = await service.eraseProduct(id);
    if (!product) return sendResponse.notFound(res, 'product');
    appCache.del(CACHE_KEYS.homePublic);
    return sendResponse.deleted(res, 'product');
  },
};

export const {
  createProduct,
  getAllProducts,
  getProductBySlug,
  getProductById,
  updateProduct,
  deleteProduct,
  setProductActiveStatus,
  retrieveProduct,
  eraseProduct,
} = wrapControllers(controllers);