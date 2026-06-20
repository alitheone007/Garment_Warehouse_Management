// Centralized testIds keep tests readable.
export const TID = {
  // Login
  loginEmail: 'login-email-input',
  loginPassword: 'login-password-input',
  loginSubmit: 'login-submit-button',
  loginError: 'login-error',

  // Layout
  sidebarLogo: 'sidebar-logo',
  sidebarNav: (slug) => `sidebar-nav-${slug}`,
  topbarUser: 'topbar-user-menu',
  topbarLogout: 'topbar-logout-btn',

  // Dashboard
  kpi: (slug) => `kpi-${slug}`,
  chartSales: 'chart-sales-trend',
  topProducts: 'top-products-list',
  topStores: 'top-stores-list',

  // Products
  productsTable: 'products-table',
  productsSearch: 'products-search-input',
  productsAddBtn: 'products-add-btn',
  productRow: (id) => `product-row-${id}`,

  // POS
  posBarcode: 'pos-barcode-input',
  posStoreSelect: 'pos-store-select',
  posCartItem: (id) => `pos-cart-item-${id}`,
  posCheckout: 'pos-checkout-btn',
  posTotal: 'pos-cart-total',
  posInvoice: 'pos-invoice-modal',

  // Transfers
  transferRow: (id) => `transfer-row-${id}`,
  transferStatus: (id) => `transfer-status-${id}`,
  transferAction: (id, action) => `transfer-${action}-${id}`,
};
