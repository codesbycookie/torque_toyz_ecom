# Git Commit Rules
When writing git commit messages, the entire commit message (including the subject line and description) must be written in lowercase. Do not use any uppercase letters, no matter what.

# API Consumption & Architecture Rules
- NEVER import `apiRequest` or `apiurls` directly in pages, components, or UI views.
- All API, CRUD, and store-related operations must be encapsulated exclusively within modules (`src/modules/<entity>/`) using `createCrud`, `createEntityStore`, and `createEntityQueryActions`.
- All modules must be registered in `ApiContext` (`src/core/contexts/api.context.jsx`).
- In pages and components, always access API methods, store data (list, pagination, loading states), and operations strictly through `useApi()` (e.g., `const { products, categories, cart, wishlist } = useApi()`).
- Always use backend data and server-side pagination (`page`, `limit`, `sortBy`, `order`, and backend filters) rather than fetching entire datasets to filter or paginate on the client side.

# Standard Module Architecture & File Responsibilities
Every module across both `customer` and `admin` applications MUST follow this strict file structure and methodology without exception:

1. **`api.urls.jsx` First**:
   - Always configure all required endpoints first in `src/core/api/api.urls.jsx` before building the module.
   - Every entity endpoint must follow the structured `{ method, url }` pattern:
     ```javascript
     cart: {
       get: { method: "get", url: () => `${base_url}/carts` },
       addItem: { method: "post", url: () => `${base_url}/carts/items` },
       updateQuantity: { method: "put", url: () => `${base_url}/carts/items` },
       removeItem: { method: "delete", url: (id) => `${base_url}/carts/items/${id}` },
       updateAddress: { method: "put", url: () => `${base_url}/carts/address` },
       clear: { method: "delete", url: () => `${base_url}/carts` },
       checkout: { method: "post", url: () => `${base_url}/carts/checkout` },
     }
     ```

2. **Use `crudFactory` (`createCrud`)**:
   - Initialize CRUD operations inside `<entity>.module.jsx` using `createCrud({ entity, urls, store, getRole })`.
   - Never write manual ad-hoc `fetch` or `apiRequest` calls when standard CRUD operations or factory methods apply.

3. **Use Proper Zustand Store File (`<entity>.store.jsx`)**:
   - Dedicated Zustand store created via `createEntityStore("<entity>")` from `@/core/factory/entity.store`.
   - Contains standard entity state (`list`, `current`, `loading`, `pagination`, `query`, and helper actions). Entity-specific extra state (e.g. cart items, pricing, guest identity) is neatly integrated on top of this foundation.

4. **`<entity>.form.jsx`**:
   - Contains the pure reusable form component (e.g., `<EntityForm form={form} />`).
   - The same form is reused for both Create and Edit modals:
     - **Create mode**: Initialized with empty fields / default values.
     - **Edit mode**: Initialized with prefilled fields from the active entity.

5. **`<entity>.modal.components.jsx`**:
   - Contains the modal UI components/dialogs (`Create`, `Edit`, `View`, `Delete`, `Clear`, etc.).
   - Utilizes `useForm`, `useSubmit`, `useAsync`, and embeds `<EntityForm />` where applicable.

6. **`<entity>.modals.jsx`**:
   - Exports the registry object of all modal components for the module:
     ```javascript
     export const modals = {
       create: Create,
       edit: Edit,
       delete: Delete,
       ...
     };
     ```

7. **`<entity>.module.jsx`**:
   - Central orchestrator that imports everything: configs, store, modals, and CRUD factories.
   - Initializes `createCrud({ entity, urls, store })`.
   - Defines all modal openers (`openCreate`, `openEdit`, `openDelete`, etc.) via `useUI().openModal(modals.<action>, ...)`.
   - Exposes state, CRUD operations, openers, and custom entity actions to `ApiContext`.

8. **`index.jsx`**:
   - Clean entry file wrapping up the entire module and exporting its hook:
     ```javascript
     export { useEntityModule } from "./<entity>.module";
     ```
