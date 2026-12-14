import { Route, Routes } from 'react-router-dom';
import { CheckoutLayout, Layout } from './components/Layout';
import { NotFoundBlock, useTitle } from './components/ui';
import { AccountLayout } from './pages/account/AccountLayout';
import { Addresses, Favourites, FollowedAuthors, MyReviews } from './pages/account/Lists';
import { OrderDetail } from './pages/account/OrderDetail';
import { Orders } from './pages/account/Orders';
import { ChangePassword, Profile } from './pages/account/Profile';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/Auth';
import { AuthorPage, AuthorsPage } from './pages/AuthorPage';
import { BookPage } from './pages/BookPage';
import { CartPage } from './pages/CartPage';
import { Checkout } from './pages/Checkout';
import { CheckoutResult, CheckoutRetry } from './pages/CheckoutResult';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { Listing } from './pages/Listing';
import { StaticPage } from './pages/StaticPage';
import { t } from './i18n';

function NotFound() {
  useTitle(t('الصفحة غير موجودة'));
  return <div className="container page"><NotFoundBlock /></div>;
}

export function App() {
  return (
    <Routes>
      <Route element={<CheckoutLayout />}>
        <Route path="checkout" element={<Checkout />} />
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shelves/:slug" element={<Listing kind="shelf" />} />
        <Route path="books" element={<Listing kind="all" />} />
        <Route path="bestsellers" element={<Listing kind="bestsellers" />} />
        <Route path="new" element={<Listing kind="new" />} />
        <Route path="offers" element={<Listing kind="offers" />} />
        <Route path="search" element={<Listing kind="search" />} />
        <Route path="books/:slug" element={<BookPage />} />
        <Route path="authors" element={<AuthorsPage />} />
        <Route path="authors/:slug" element={<AuthorPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout/result" element={<CheckoutResult />} />
        <Route path="checkout/retry" element={<CheckoutRetry />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="contact" element={<Contact />} />
        <Route path="pages/:page" element={<StaticPage />} />
        <Route path="account" element={<AccountLayout />}>
          <Route index element={<Profile />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:number" element={<OrderDetail />} />
          <Route path="addresses" element={<Addresses />} />
          <Route path="favourites" element={<Favourites />} />
          <Route path="authors" element={<FollowedAuthors />} />
          <Route path="reviews" element={<MyReviews />} />
          <Route path="password" element={<ChangePassword />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
