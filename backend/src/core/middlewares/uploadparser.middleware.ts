import { Request, Response, NextFunction } from 'express';

export const parseUserUpload = (req: Request, res: Response, next: NextFunction) => {
  const reqAny = req as any;
  if (reqAny.file) {
    req.body.profile = { url: reqAny.file.path || 'http://dummy.url/test.jpg' };
  }
  
  // Handle form-data stringified booleans and objects
  if (req.body.acceptTerms === 'true') req.body.acceptTerms = true;
  if (req.body.acceptTerms === 'false') req.body.acceptTerms = false;
  
  if (typeof req.body.address === 'string') {
    try {
      req.body.address = JSON.parse(req.body.address);
    } catch (e) {
      // let zod validation fail naturally
    }
  }

  next();
};

export const parseProductUpload = (req: Request, res: Response, next: NextFunction) => {
  const reqAny = req as any;
  if (reqAny.files && Array.isArray(reqAny.files) && reqAny.files.length > 0) {
    req.body.images = reqAny.files.map((file: any) => file.path || 'http://dummy.url/test.jpg');
  }

  // Handle form-data stringified numbers & booleans
  if (req.body.weight !== undefined) req.body.weight = Number(req.body.weight);
  if (req.body.stock !== undefined) req.body.stock = Number(req.body.stock);
  if (req.body.price !== undefined) req.body.price = Number(req.body.price);
  if (req.body.active === 'true') req.body.active = true;
  if (req.body.active === 'false') req.body.active = false;
  if (req.body.is_whatsapp === 'true') req.body.is_whatsapp = true;
  if (req.body.is_whatsapp === 'false') req.body.is_whatsapp = false;

  // Handle form-data stringified ui object
  if (typeof req.body.ui === 'string') {
    try {
      req.body.ui = JSON.parse(req.body.ui);
    } catch (e) {
      // let zod validation fail or pass naturally
    }
  }

  if (req.body.ui && typeof req.body.ui === 'object') {
    if (req.body.ui.slash_price !== undefined) {
      req.body.ui.slash_price = Number(req.body.ui.slash_price) || 0;
    }
    if (req.body.ui.actual_price !== undefined) {
      req.body.ui.actual_price = Number(req.body.ui.actual_price) || 0;
      if (req.body.price === undefined || req.body.price === 0) {
        req.body.price = req.body.ui.actual_price;
      }
    }
    if (req.body.ui.is_trending === 'true' || req.body.ui.is_trending === true) {
      req.body.ui.is_trending = true;
    } else if (req.body.ui.is_trending === 'false' || req.body.ui.is_trending === false) {
      req.body.ui.is_trending = false;
    }
    if (typeof req.body.ui.badges === 'string') {
      try {
        req.body.ui.badges = JSON.parse(req.body.ui.badges);
      } catch {
        req.body.ui.badges = req.body.ui.badges.split(',').map((b: string) => b.trim()).filter(Boolean);
      }
    }
  }

  if (
    req.body.price !== undefined &&
    req.body.ui &&
    typeof req.body.ui === 'object' &&
    req.body.ui.actual_price === undefined
  ) {
    req.body.ui.actual_price = req.body.price;
  }

  next();
};

export const parseCategoryUpload = (req: Request, res: Response, next: NextFunction) => {
  const reqAny = req as any;
  const existingImages = Array.isArray(req.body.existingImages)
    ? req.body.existingImages
    : req.body.existingImages
      ? [req.body.existingImages]
      : [];

  if (reqAny.files && Array.isArray(reqAny.files) && reqAny.files.length > 0) {
    const uploaded = reqAny.files.map((file: any) => file.path || 'http://dummy.url/test.jpg');
    req.body.images = [...existingImages, ...uploaded];
  } else if (reqAny.file) {
    req.body.images = [...existingImages, reqAny.file.path || 'http://dummy.url/test.jpg'];
  } else if (typeof req.body.images === 'string') {
    try {
      const parsed = JSON.parse(req.body.images);
      req.body.images = Array.isArray(parsed) ? parsed : [req.body.images];
    } catch {
      req.body.images = req.body.images ? [req.body.images] : [];
    }
  } else if (existingImages.length > 0) {
    req.body.images = existingImages;
  }

  delete req.body.existingImages;

  if (req.body.active === 'true') req.body.active = true;
  if (req.body.active === 'false') req.body.active = false;
  if (req.body.is_whatsapp === 'true') req.body.is_whatsapp = true;
  if (req.body.is_whatsapp === 'false') req.body.is_whatsapp = false;

  next();
};
