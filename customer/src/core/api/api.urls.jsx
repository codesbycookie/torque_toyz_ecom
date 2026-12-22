const base_url = import.meta.env.VITE_BASE_URL || 'http://localhost:3000/api/v1';

const apiurls = {
  auth: {
    login: { method: "post", url: () => `${base_url}/auths/login` },
    register: { method: "post", url: () => `${base_url}/auths/register` },
    me: { method: "get", url: () => `${base_url}/auths/me` },
    logout: { method: "post", url: () => `${base_url}/auths/logout` },
    changePassword: {
      method: "post",
      url: () => `${base_url}/auths/change-password`,
    },
    adminResetPassword: {
      method: "post",
      url: () => `${base_url}/auths/admin/reset-password`,
    },
    resetPassword: {
      method: "post",
      url: () => `${base_url}/auths/reset-password`,
    },
  },

  otps: {
    send: { method: "post", url: () => `${base_url}/otps/send` },
    verify: { method: "post", url: () => `${base_url}/otps/verify` },
  },

  users: {
    create: { method: "post", url: () => `${base_url}/users` },
    getAll: { method: "get", url: () => `${base_url}/users` },
    getOne: { method: "get", url: (id) => `${base_url}/users/${id}` },
    edit: { method: "put", url: (id) => `${base_url}/users/${id}` },
    delete: { method: "delete", url: (id) => `${base_url}/users/${id}` },
    setActiveStatus: {
      method: "patch",
      url: (id) => `${base_url}/users/${id}/active-status`,
    },
    retrieve: {
      method: "put",
      url: (id) => `${base_url}/users/${id}/retrieve`,
    },
    erase: { method: "delete", url: (id) => `${base_url}/users/${id}/erase` },
  },

  products: {
    create: { method: "post", url: () => `${base_url}/products` },
    getAll: { method: "get", url: () => `${base_url}/products` },
    getBySlug: {
      method: "get",
      url: (slug) => `${base_url}/products/slug/${slug}`,
    },
    getProductBySlug: {
      method: "get",
      url: (slug) => `${base_url}/products/slug/${slug}`,
    },
    getOne: { method: "get", url: (id) => `${base_url}/products/${id}` },
    edit: { method: "put", url: (id) => `${base_url}/products/${id}` },
    delete: { method: "delete", url: (id) => `${base_url}/products/${id}` },
    setActiveStatus: {
      method: "patch",
      url: (id) => `${base_url}/products/${id}/active-status`,
    },
    retrieve: {
      method: "put",
      url: (id) => `${base_url}/products/${id}/retrieve`,
    },
    erase: {
      method: "delete",
      url: (id) => `${base_url}/products/${id}/erase`,
    },
  },

  categories: {
    getAll: { method: "get", url: () => `${base_url}/categories` },
    getOne: { method: "get", url: (id) => `${base_url}/categories/${id}` },
    getBySlug: {
      method: "get",
      url: (slug) => `${base_url}/categories/slug/${slug}`,
    },
  },

  recommendations: {
    get: {
      method: "get",
      url: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return `${base_url}/recommendations${query ? `?${query}` : ""}`;
      },
    },
  },

  locations: {
    create: { method: "post", url: () => `${base_url}/locations` },
    getAll: { method: "get", url: () => `${base_url}/locations` },
    getOne: { method: "get", url: (id) => `${base_url}/locations/${id}` },
    edit: { method: "put", url: (id) => `${base_url}/locations/${id}` },
    delete: { method: "delete", url: (id) => `${base_url}/locations/${id}` },
    getRate: {
      method: "get",
      url: (id, kgs) => `${base_url}/locations/${id}/rate?kgs=${kgs}`,
    },
    setDeliverableStatus: {
      method: "patch",
      url: (id) => `${base_url}/locations/${id}/deliverable-status`,
    },
    addSlab: {
      method: "post",
      url: (id) => `${base_url}/locations/${id}/slabs`,
    },
    updateSlab: {
      method: "put",
      url: (id, slabId) => `${base_url}/locations/${id}/slabs/${slabId}`,
    },
    removeSlab: {
      method: "delete",
      url: (id, slabId) => `${base_url}/locations/${id}/slabs/${slabId}`,
    },
  },

  orders: {
    create: { method: "post", url: () => `${base_url}/orders` },
    getAll: { method: "get", url: () => `${base_url}/orders` },
    getMine: { method: "get", url: () => `${base_url}/orders/my-orders` },
    getOne: { method: "get", url: (id) => `${base_url}/orders/${id}` },
    downloadInvoice: {
      method: "download",
      url: (id) => `${base_url}/orders/${id}/invoice`,
    },
    delete: { method: "delete", url: (id) => `${base_url}/orders/${id}` },
    updateStatus: {
      method: "patch",
      url: (id) => `${base_url}/orders/${id}/status`,
    },
    updatePaymentStatus: {
      method: "patch",
      url: (id) => `${base_url}/orders/${id}/payment-status`,
    },
    retrieve: {
      method: "put",
      url: (id) => `${base_url}/orders/${id}/retrieve`,
    },
  },

  reviews: {
    create: { method: "post", url: () => `${base_url}/reviews` },
    getAll: { method: "get", url: () => `${base_url}/reviews` },
    getByProduct: {
      method: "get",
      url: (productId) => `${base_url}/reviews/product/${productId}`,
    },
    getOne: { method: "get", url: (id) => `${base_url}/reviews/${id}` },
    edit: { method: "put", url: (id) => `${base_url}/reviews/${id}` },
    delete: { method: "delete", url: (id) => `${base_url}/reviews/${id}` },
    deleteAdmin: {
      method: "delete",
      url: (id) => `${base_url}/reviews/${id}/admin`,
    },
    setActiveStatus: {
      method: "patch",
      url: (id) => `${base_url}/reviews/${id}/active-status`,
    },
    retrieve: {
      method: "put",
      url: (id) => `${base_url}/reviews/${id}/retrieve`,
    },
  },

  cart: {
    get: { method: "get", url: () => `${base_url}/carts` },
    addItem: { method: "post", url: () => `${base_url}/carts/items` },
    updateQuantity: { method: "put", url: () => `${base_url}/carts/items` },
    removeItem: {
      method: "delete",
      url: (productId) => `${base_url}/carts/items/${productId}`,
    },
    updateAddress: { method: "put", url: () => `${base_url}/carts/address` },
    clear: { method: "delete", url: () => `${base_url}/carts` },
    checkout: { method: "post", url: () => `${base_url}/carts/checkout` },
  },

  wishlist: {
    get: { method: "get", url: () => `${base_url}/wishlists` },
    addProduct: { method: "post", url: () => `${base_url}/wishlists` },
    removeProduct: {
      method: "delete",
      url: (productId) => `${base_url}/wishlists/${productId}`,
    },
    clear: { method: "delete", url: () => `${base_url}/wishlists` },
  },

  payments: {
    verify: { method: "post", url: () => `${base_url}/payments/verify` },
    refund: { method: "post", url: () => `${base_url}/payments/refund` },
  },

  settings: {
    public: { method: "get", url: () => `${base_url}/settings/public` },
    get: { method: "get", url: () => `${base_url}/settings` },
    getRaw: { method: "get", url: () => `${base_url}/settings/raw` },
    update: { method: "put", url: (key) => `${base_url}/settings/${key}` },
    bulkUpdate: { method: "put", url: () => `${base_url}/settings/bulk` },
  },

  otp: {
    send: { method: "post", url: () => `${base_url}/otps/send` },
    verify: { method: "post", url: () => `${base_url}/otps/verify` },
  },

  analytics: {
    revenueSummary: {
      method: "get",
      url: () => `${base_url}/analytics/revenue-summary`,
    },
    revenueByMonth: {
      method: "get",
      url: () => `${base_url}/analytics/revenue-by-month`,
    },
    orderStatusBreakdown: {
      method: "get",
      url: () => `${base_url}/analytics/order-status-breakdown`,
    },
    topProducts: {
      method: "get",
      url: () => `${base_url}/analytics/top-products`,
    },
    revenueByLocation: {
      method: "get",
      url: () => `${base_url}/analytics/revenue-by-location`,
    },
    customerInsights: {
      method: "get",
      url: () => `${base_url}/analytics/customer-insights`,
    },
    inventoryVelocity: {
      method: "get",
      url: () => `${base_url}/analytics/inventory-velocity`,
    },
    deliveryPerformance: {
      method: "get",
      url: () => `${base_url}/analytics/delivery-performance`,
    },
    cancellationRefundRate: {
      method: "get",
      url: () => `${base_url}/analytics/cancellation-refund-rate`,
    },
    peakTimes: {
      method: "get",
      url: () => `${base_url}/analytics/peak-times`,
    },
  },

  home: {
    get: {
      method: "get",
      url: () => `${base_url}/home`,
    },
  },
};

export { apiurls };
