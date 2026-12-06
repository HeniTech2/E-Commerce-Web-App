import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import FittingRoom from "./pages/FittingRoom"; // NEW (fitting room)
import Product from "./pages/Product";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Orders from "./pages/Orders";
import Wishlist from "./pages/Wishlist";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword"; // NEW
import ResetPassword from "./pages/ResetPassword"; // NEW
import Profile from "./pages/Profile";
import AdminLayout from "./admin/AdminLayout";
import Dashboard from "./admin/pages/Dashboard";
import AdminProducts from "./admin/pages/Products";
import AdminOrders from "./admin/pages/Orders";
import AdminLogin from "./admin/pages/AdminLogin";
import AdminSettings from "./admin/pages/Settings";
import AdminCustomizer from "./admin/pages/Customizer";
import AdminCategories from "./admin/pages/Categories";
import AdminCustomers from "./admin/pages/Customers";
import AdminPayments from "./admin/pages/Payments";
import AdminCoupons from "./admin/pages/Coupons";
import AdminAnalytics from "./admin/pages/Analytics";
import AdminMarketing from "./admin/pages/Marketing";
import AdminReviews from "./admin/pages/Reviews";
import AdminMessages from "./admin/pages/Messages";
import AdminBlog from "./admin/pages/Blog"; // NEW
import Faq from "./pages/Faq";
import TrackOrder from "./pages/TrackOrder";
import Blog from "./pages/Blog";
import Videos from "./pages/Videos"; // NEW
import BlogPost from "./pages/BlogPost";
import NotFound from "./pages/NotFound"; // NEW
import { ThemeProvider } from "./admin/context/ThemeContext";
import RequireAdmin from "./admin/components/RequireAdmin";
import { StorefrontThemeProvider } from "./context/StorefrontThemeContext";
import StorefrontBackground from "./components/StorefrontBackground";
import ChatWidget from "./components/ChatWidget";
import MobileTabBar from "./components/MobileTabBar";
import AnnouncementBar from "./components/AnnouncementBar";

function App() {
  return (
    <Routes>
      {/* Admin */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <ThemeProvider>
              <AdminLayout />
            </ThemeProvider>
          </RequireAdmin>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="customizer" element={<AdminCustomizer />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="coupons" element={<AdminCoupons />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="marketing" element={<AdminMarketing />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="blog" element={<AdminBlog />} /> {/* NEW */}
      </Route>

      {/* Storefront */}
      <Route
        path="/*"
        element={
          <StorefrontThemeProvider>
            <StorefrontBackground>
              <div className="min-h-screen flex flex-col font-body text-ink">
                <AnnouncementBar />
                <Navbar />
                <main className="flex-1 pb-16 md:pb-0">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/fitting-room" element={<FittingRoom />} /> {/* NEW (fitting room) */}
                    <Route path="/product/:id" element={<Product />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/order-success" element={<OrderSuccess />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/faq" element={<Faq />} />
                    <Route path="/track" element={<TrackOrder />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/blog/:slug" element={<BlogPost />} />
                    <Route path="/videos" element={<Videos />} /> {/* NEW */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} /> {/* NEW */}
                    <Route path="/reset-password" element={<ResetPassword />} /> {/* NEW */}
                    <Route path="*" element={<NotFound />} /> {/* NEW: 404 */}
                  </Routes>
                </main>
                <Footer />
              </div>
              <MobileTabBar />
              <ChatWidget />
            </StorefrontBackground>
          </StorefrontThemeProvider>
        }
      />
    </Routes>
  );
}

export default App;