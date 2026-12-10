import type { RouteRecordRaw } from 'vue-router';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    requiresAdmin?: boolean;
    /** Use the dark theme (3D builder). */
    dark?: boolean;
    titleKey?: string;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/builder',
    component: () => import('@/layouts/BuilderLayout.vue'),
    meta: { dark: true },
    children: [{ path: '', name: 'builder', component: () => import('@/pages/BuilderPage.vue'), meta: { titleKey: 'nav.builder' } }],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAdmin: true },
    children: [
      { path: '', name: 'admin', component: () => import('@/pages/admin/DashboardPage.vue'), meta: { titleKey: 'admin.nav.overview' } },
      { path: 'products', name: 'admin-products', component: () => import('@/pages/admin/ProductsPage.vue'), meta: { titleKey: 'admin.nav.products' } },
      { path: 'products/new', name: 'admin-product-new', component: () => import('@/pages/admin/ProductEditPage.vue'), meta: { titleKey: 'admin.products.new' } },
      { path: 'products/:id', name: 'admin-product-edit', component: () => import('@/pages/admin/ProductEditPage.vue'), props: true, meta: { titleKey: 'admin.products.edit' } },
      { path: 'tags', name: 'admin-tags', component: () => import('@/pages/admin/TagsPage.vue'), meta: { titleKey: 'admin.nav.tags' } },
      { path: 'orders', name: 'admin-orders', component: () => import('@/pages/admin/OrdersPage.vue'), meta: { titleKey: 'admin.nav.orders' } },
      { path: 'orders/:id', name: 'admin-order', component: () => import('@/pages/admin/OrderDetailPage.vue'), props: true, meta: { titleKey: 'admin.orders.detail' } },
      { path: 'gallery', name: 'admin-gallery', component: () => import('@/pages/admin/GalleryAdminPage.vue'), meta: { titleKey: 'admin.nav.gallery' } },
      { path: 'settings', name: 'admin-settings', component: () => import('@/pages/admin/SettingsPage.vue'), meta: { titleKey: 'admin.nav.settings' } },
    ],
  },
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/pages/HomePage.vue') },
      { path: 'shop', name: 'shop', component: () => import('@/pages/ShopPage.vue'), meta: { titleKey: 'nav.shop' } },
      { path: 'shop/:id', name: 'product', component: () => import('@/pages/ProductPage.vue'), props: true, meta: { titleKey: 'nav.shop' } },
      { path: 'cart', name: 'cart', component: () => import('@/pages/CartPage.vue'), meta: { titleKey: 'cart.title' } },
      { path: 'checkout', name: 'checkout', component: () => import('@/pages/CheckoutPage.vue'), meta: { requiresAuth: true, titleKey: 'checkout.title' } },
      { path: 'gallery', name: 'gallery', component: () => import('@/pages/GalleryPage.vue'), meta: { titleKey: 'nav.gallery' } },
      { path: 'gallery/:id', name: 'gallery-entry', component: () => import('@/pages/GalleryEntryPage.vue'), props: true, meta: { titleKey: 'nav.gallery' } },
      { path: 'login', name: 'login', component: () => import('@/pages/LoginPage.vue'), meta: { titleKey: 'auth.login' } },
      { path: 'register', name: 'register', component: () => import('@/pages/RegisterPage.vue'), meta: { titleKey: 'auth.register' } },
      {
        path: 'account',
        component: () => import('@/layouts/AccountLayout.vue'),
        meta: { requiresAuth: true },
        children: [
          { path: '', name: 'account-profile', component: () => import('@/pages/account/ProfilePage.vue'), meta: { titleKey: 'account.nav.profile' } },
          { path: 'orders', name: 'account-orders', component: () => import('@/pages/account/OrdersPage.vue'), meta: { titleKey: 'account.nav.orders' } },
          { path: 'orders/:id', name: 'account-order', component: () => import('@/pages/account/OrderDetailPage.vue'), props: true, meta: { titleKey: 'account.nav.orders' } },
          { path: 'designs', name: 'account-designs', component: () => import('@/pages/account/DesignsPage.vue'), meta: { titleKey: 'account.nav.designs' } },
          { path: 'wishlist', name: 'account-wishlist', component: () => import('@/pages/account/WishlistPage.vue'), meta: { titleKey: 'account.nav.wishlist' } },
          { path: 'submissions', name: 'account-submissions', component: () => import('@/pages/account/SubmissionsPage.vue'), meta: { titleKey: 'account.nav.submissions' } },
        ],
      },
      { path: ':catchAll(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue'), meta: { titleKey: 'errors.notFoundTitle' } },
    ],
  },
];

export default routes;
