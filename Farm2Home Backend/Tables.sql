-- ============================================
-- FARM2HOME DATABASE SCHEMA
-- ============================================
-- 
-- This file contains all table definitions for the Farm2Home application
-- Run this SQL in your Supabase SQL Editor to set up the database
-- 
-- Tables:
--   1. profiles - User profile information
--   2. user_addresses - Delivery addresses
--   3. farmers - Farmer-specific information
--   4. products - Farm products
--   5. product_images - Product images
--   6. categories - Product categories
--   7. orders - Customer orders
--   8. order_items - Items in each order
--   9. reviews - Product reviews
--   10. wishlists - User wishlists
--   11. cart_items - Shopping cart items
--   12. otp_verifications - Email OTP for signup/login/forgot password
--
-- Prerequisites:
--   - Supabase project with auth.users table enabled
--   - uuid-ossp extension enabled
--
-- ============================================

-- Drop existing tables if they exist (in correct order due to foreign key dependencies)
DROP TABLE IF EXISTS otp_verifications CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS wishlists CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS product_images CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS farmers CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS user_addresses CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS ensure_single_default_address() CASCADE;
DROP FUNCTION IF EXISTS generate_order_number() CASCADE;
DROP FUNCTION IF EXISTS update_product_rating() CASCADE;
DROP FUNCTION IF EXISTS cleanup_expired_otps() CASCADE;

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PROFILES TABLE
-- ============================================

-- Create profiles table linked to auth.users
-- This stores additional user information beyond what Supabase Auth provides
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  username VARCHAR(100),
  phone VARCHAR(20),
  avatar_url TEXT,
  role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'farmer', 'admin')),
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  date_of_birth DATE,
  gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
  preferred_language VARCHAR(10) DEFAULT 'en',
  notification_preferences JSONB DEFAULT '{"email": true, "sms": true, "push": true}'::jsonb,
  last_login_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for profiles table
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_phone ON profiles(phone);
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_is_active ON profiles(is_active);
CREATE INDEX idx_profiles_created_at ON profiles(created_at DESC);

-- Enable RLS for profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles table
CREATE POLICY "Service role can manage profiles" 
  ON profiles FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Users can view own profile" 
  ON profiles FOR SELECT 
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE 
  USING (auth.uid() = id);

CREATE POLICY "Public can view basic profile info" 
  ON profiles FOR SELECT 
  USING (is_active = true);

-- Trigger to update updated_at on profile changes
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, phone, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create profile when user signs up via Supabase Auth
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Profiles table created successfully!';
  RAISE NOTICE 'Auto-profile creation trigger enabled';
END $$;

-- ============================================
-- USER ADDRESSES TABLE
-- ============================================

-- Create user_addresses table for delivery addresses
CREATE TABLE user_addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label VARCHAR(50) NOT NULL,
  full_name VARCHAR(255),
  phone VARCHAR(20),
  flat_house VARCHAR(255) NOT NULL,
  street_area VARCHAR(255) NOT NULL,
  landmark VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  country VARCHAR(100) DEFAULT 'India',
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_default BOOLEAN DEFAULT FALSE,
  address_type VARCHAR(20) DEFAULT 'home' CHECK (address_type IN ('home', 'work', 'other')),
  delivery_instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for user_addresses table
CREATE INDEX idx_user_addresses_user_id ON user_addresses(user_id);
CREATE INDEX idx_user_addresses_is_default ON user_addresses(is_default);
CREATE INDEX idx_user_addresses_city ON user_addresses(city);
CREATE INDEX idx_user_addresses_pincode ON user_addresses(pincode);

-- Enable RLS for user_addresses
ALTER TABLE user_addresses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_addresses table
CREATE POLICY "Service role can manage addresses" 
  ON user_addresses FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Users can view own addresses" 
  ON user_addresses FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own addresses" 
  ON user_addresses FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own addresses" 
  ON user_addresses FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own addresses" 
  ON user_addresses FOR DELETE 
  USING (auth.uid() = user_id);

-- Trigger to update updated_at on address changes
CREATE TRIGGER update_user_addresses_updated_at
  BEFORE UPDATE ON user_addresses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to ensure only one default address per user
CREATE OR REPLACE FUNCTION ensure_single_default_address()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default = TRUE THEN
    UPDATE user_addresses
    SET is_default = FALSE
    WHERE user_id = NEW.user_id AND id != NEW.id AND is_default = TRUE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for single default address
CREATE TRIGGER ensure_single_default_address_trigger
  BEFORE INSERT OR UPDATE ON user_addresses
  FOR EACH ROW
  WHEN (NEW.is_default = TRUE)
  EXECUTE FUNCTION ensure_single_default_address();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'User addresses table created successfully!';
  RAISE NOTICE 'Row Level Security enabled';
END $$;

-- ============================================
-- CATEGORIES TABLE
-- ============================================

-- Create categories table for product categorization
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  icon VARCHAR(50),
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for categories table
CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_categories_parent_id ON categories(parent_id);
CREATE INDEX idx_categories_is_active ON categories(is_active);
CREATE INDEX idx_categories_display_order ON categories(display_order);

-- Enable RLS for categories
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies for categories table
CREATE POLICY "Service role can manage categories" 
  ON categories FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can view active categories" 
  ON categories FOR SELECT 
  USING (is_active = true);

-- Trigger to update updated_at on category changes
CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Categories table created successfully!';
END $$;

-- ============================================
-- FARMERS TABLE
-- ============================================

-- Create farmers table for farmer-specific information
CREATE TABLE farmers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  farm_name VARCHAR(255) NOT NULL,
  farm_description TEXT,
  farm_size VARCHAR(50),
  farm_address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  specializations TEXT[],
  certifications TEXT[],
  years_of_experience INT,
  is_organic BOOLEAN DEFAULT FALSE,
  bank_account_number VARCHAR(50),
  bank_name VARCHAR(100),
  bank_ifsc VARCHAR(20),
  upi_id VARCHAR(100),
  avg_rating DECIMAL(2, 1) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  total_orders INT DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  verification_documents JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for farmers table
CREATE INDEX idx_farmers_user_id ON farmers(user_id);
CREATE INDEX idx_farmers_city ON farmers(city);
CREATE INDEX idx_farmers_state ON farmers(state);
CREATE INDEX idx_farmers_is_organic ON farmers(is_organic);
CREATE INDEX idx_farmers_is_verified ON farmers(is_verified);
CREATE INDEX idx_farmers_avg_rating ON farmers(avg_rating DESC);
CREATE INDEX idx_farmers_is_active ON farmers(is_active);

-- Enable RLS for farmers
ALTER TABLE farmers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for farmers table
CREATE POLICY "Service role can manage farmers" 
  ON farmers FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Users can view own farmer profile" 
  ON farmers FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own farmer profile" 
  ON farmers FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view active verified farmers" 
  ON farmers FOR SELECT 
  USING (is_active = true AND is_verified = true);

-- Trigger to update updated_at on farmer changes
CREATE TRIGGER update_farmers_updated_at
  BEFORE UPDATE ON farmers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Farmers table created successfully!';
  RAISE NOTICE 'Row Level Security enabled';
END $$;

-- ============================================
-- PRODUCTS TABLE
-- ============================================

-- Create products table for farm products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  compare_at_price DECIMAL(10, 2),
  unit VARCHAR(20) DEFAULT 'kg',
  min_order_quantity DECIMAL(10, 2) DEFAULT 1,
  max_order_quantity DECIMAL(10, 2),
  stock_quantity DECIMAL(10, 2) DEFAULT 0,
  is_in_stock BOOLEAN DEFAULT TRUE,
  is_organic BOOLEAN DEFAULT FALSE,
  harvest_date DATE,
  expiry_date DATE,
  nutritional_info JSONB,
  tags TEXT[],
  avg_rating DECIMAL(2, 1) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  total_sold INT DEFAULT 0,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'out_of_stock', 'pending')),
  featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for products table
CREATE INDEX idx_products_farmer_id ON products(farmer_id);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_is_organic ON products(is_organic);
CREATE INDEX idx_products_avg_rating ON products(avg_rating DESC);
CREATE INDEX idx_products_featured ON products(featured);
CREATE INDEX idx_products_created_at ON products(created_at DESC);

-- Create full-text search index
CREATE INDEX idx_products_search ON products USING gin(to_tsvector('english', name || ' ' || COALESCE(description, '')));

-- Enable RLS for products
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- RLS Policies for products table
CREATE POLICY "Service role can manage products" 
  ON products FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Farmers can view own products" 
  ON products FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM farmers 
      WHERE farmers.id = products.farmer_id 
      AND farmers.user_id = auth.uid()
    )
  );

CREATE POLICY "Farmers can insert own products" 
  ON products FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM farmers 
      WHERE farmers.id = products.farmer_id 
      AND farmers.user_id = auth.uid()
    )
  );

CREATE POLICY "Farmers can update own products" 
  ON products FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM farmers 
      WHERE farmers.id = products.farmer_id 
      AND farmers.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view active products" 
  ON products FOR SELECT 
  USING (status = 'active');

-- Trigger to update updated_at on product changes
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Products table created successfully!';
  RAISE NOTICE 'Full-text search enabled';
END $$;

-- ============================================
-- PRODUCT IMAGES TABLE
-- ============================================

-- Create product_images table for storing product photos
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text VARCHAR(255),
  position INT DEFAULT 0,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for product_images table
CREATE INDEX idx_product_images_product_id ON product_images(product_id);
CREATE INDEX idx_product_images_position ON product_images(position);
CREATE INDEX idx_product_images_is_primary ON product_images(is_primary);

-- Enable RLS for product_images
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- RLS Policies for product_images table
CREATE POLICY "Service role can manage product images" 
  ON product_images FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can view product images" 
  ON product_images FOR SELECT 
  USING (true);

CREATE POLICY "Farmers can manage own product images" 
  ON product_images FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM products p
      JOIN farmers f ON f.id = p.farmer_id
      WHERE p.id = product_images.product_id 
      AND f.user_id = auth.uid()
    )
  );

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Product images table created successfully!';
END $$;

-- ============================================
-- ORDERS TABLE
-- ============================================

-- Create orders table for customer orders
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number VARCHAR(50) UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  address_id UUID REFERENCES user_addresses(id) ON DELETE SET NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  delivery_fee DECIMAL(10, 2) DEFAULT 0,
  tax_amount DECIMAL(10, 2) DEFAULT 0,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(30) DEFAULT 'pending' CHECK (status IN (
    'pending', 'confirmed', 'processing', 'packed', 'shipped', 
    'out_for_delivery', 'delivered', 'cancelled', 'refunded'
  )),
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN (
    'pending', 'paid', 'failed', 'refunded'
  )),
  payment_method VARCHAR(20),
  payment_id VARCHAR(100),
  delivery_date DATE,
  delivery_slot VARCHAR(50),
  delivery_instructions TEXT,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  cancellation_reason TEXT,
  cancelled_by UUID REFERENCES auth.users(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for orders table
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_farmer_id ON orders(farmer_id);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_delivery_date ON orders(delivery_date);

-- Enable RLS for orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for orders table
CREATE POLICY "Service role can manage orders" 
  ON orders FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Customers can view own orders" 
  ON orders FOR SELECT 
  USING (auth.uid() = customer_id);

CREATE POLICY "Customers can create orders" 
  ON orders FOR INSERT 
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Farmers can view orders for their products" 
  ON orders FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM farmers 
      WHERE farmers.id = orders.farmer_id 
      AND farmers.user_id = auth.uid()
    )
  );

CREATE POLICY "Farmers can update order status" 
  ON orders FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM farmers 
      WHERE farmers.id = orders.farmer_id 
      AND farmers.user_id = auth.uid()
    )
  );

-- Trigger to update updated_at on order changes
CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to generate order number
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
DECLARE
  year_part TEXT;
  sequence_num INTEGER;
BEGIN
  year_part := TO_CHAR(NOW(), 'YYYY');
  
  SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM 12) AS INTEGER)), 0) + 1
  INTO sequence_num
  FROM orders
  WHERE order_number LIKE 'F2H-' || year_part || '-%';
  
  NEW.order_number := 'F2H-' || year_part || '-' || LPAD(sequence_num::TEXT, 6, '0');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate order number
CREATE TRIGGER generate_order_number_trigger
  BEFORE INSERT ON orders
  FOR EACH ROW
  WHEN (NEW.order_number IS NULL OR NEW.order_number = '')
  EXECUTE FUNCTION generate_order_number();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Orders table created successfully!';
  RAISE NOTICE 'Auto-generated order numbers enabled (F2H-YYYY-XXXXXX)';
END $$;

-- ============================================
-- ORDER ITEMS TABLE
-- ============================================

-- Create order_items table for items in each order
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(255) NOT NULL,
  product_image TEXT,
  quantity DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for order_items table
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- Enable RLS for order_items
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for order_items table
CREATE POLICY "Service role can manage order items" 
  ON order_items FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Users can view own order items" 
  ON order_items FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND (orders.customer_id = auth.uid() OR 
           EXISTS (
             SELECT 1 FROM farmers 
             WHERE farmers.id = orders.farmer_id 
             AND farmers.user_id = auth.uid()
           ))
    )
  );

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Order items table created successfully!';
END $$;

-- ============================================
-- REVIEWS TABLE
-- ============================================

-- Create reviews table for product reviews
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(255),
  comment TEXT,
  images TEXT[],
  is_verified_purchase BOOLEAN DEFAULT FALSE,
  is_visible BOOLEAN DEFAULT TRUE,
  helpful_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(product_id, customer_id, order_id)
);

-- Create indexes for reviews table
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_customer_id ON reviews(customer_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);
CREATE INDEX idx_reviews_is_visible ON reviews(is_visible);
CREATE INDEX idx_reviews_created_at ON reviews(created_at DESC);

-- Enable RLS for reviews
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies for reviews table
CREATE POLICY "Service role can manage reviews" 
  ON reviews FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can view visible reviews" 
  ON reviews FOR SELECT 
  USING (is_visible = true);

CREATE POLICY "Customers can create reviews" 
  ON reviews FOR INSERT 
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can update own reviews" 
  ON reviews FOR UPDATE 
  USING (auth.uid() = customer_id);

CREATE POLICY "Customers can delete own reviews" 
  ON reviews FOR DELETE 
  USING (auth.uid() = customer_id);

-- Trigger to update updated_at on review changes
CREATE TRIGGER update_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to update product rating on review changes
CREATE OR REPLACE FUNCTION update_product_rating()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE products
    SET 
      avg_rating = COALESCE((SELECT AVG(rating)::DECIMAL(2,1) FROM reviews WHERE product_id = OLD.product_id AND is_visible = true), 0),
      total_reviews = (SELECT COUNT(*) FROM reviews WHERE product_id = OLD.product_id AND is_visible = true)
    WHERE id = OLD.product_id;
    RETURN OLD;
  ELSE
    UPDATE products
    SET 
      avg_rating = COALESCE((SELECT AVG(rating)::DECIMAL(2,1) FROM reviews WHERE product_id = NEW.product_id AND is_visible = true), 0),
      total_reviews = (SELECT COUNT(*) FROM reviews WHERE product_id = NEW.product_id AND is_visible = true)
    WHERE id = NEW.product_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updating product rating
CREATE TRIGGER update_product_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_product_rating();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Reviews table created successfully!';
  RAISE NOTICE 'Auto-rating calculation enabled';
END $$;

-- ============================================
-- WISHLISTS TABLE
-- ============================================

-- Create wishlists table for user favorites
CREATE TABLE wishlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Create indexes for wishlists table
CREATE INDEX idx_wishlists_user_id ON wishlists(user_id);
CREATE INDEX idx_wishlists_product_id ON wishlists(product_id);
CREATE INDEX idx_wishlists_created_at ON wishlists(created_at DESC);

-- Enable RLS for wishlists
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

-- RLS Policies for wishlists table
CREATE POLICY "Service role can manage wishlists" 
  ON wishlists FOR ALL 
  USING (true) WITH CHECK (true);

CREATE POLICY "Users can view own wishlist" 
  ON wishlists FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add to wishlist" 
  ON wishlists FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from wishlist" 
  ON wishlists FOR DELETE 
  USING (auth.uid() = user_id);

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Wishlists table created successfully!';
END $$;

-- ============================================
-- CART ITEMS TABLE
-- ============================================

-- Create cart_items table for persistent shopping cart
CREATE TABLE cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Create indexes for cart_items table
CREATE INDEX idx_cart_items_user_id ON cart_items(user_id);
CREATE INDEX idx_cart_items_product_id ON cart_items(product_id);

-- Enable RLS for cart_items
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for cart_items table
CREATE POLICY "Service role can manage cart_items"
  ON cart_items FOR ALL
  USING (true) WITH CHECK (true);

CREATE POLICY "Users can view own cart"
  ON cart_items FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add to cart"
  ON cart_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart"
  ON cart_items FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can remove from cart"
  ON cart_items FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_cart_items_updated_at
  BEFORE UPDATE ON cart_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Cart items table created successfully!';
END $$;

-- ============================================
-- OTP VERIFICATIONS TABLE
-- ============================================

-- Create otp_verifications table for email OTP verification
-- Used for: signup verification, forgot password, login with OTP
CREATE TABLE otp_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL,
  otp_code VARCHAR(10) NOT NULL,
  purpose VARCHAR(30) NOT NULL CHECK (purpose IN ('signup', 'login', 'forgot_password')),
  is_verified BOOLEAN DEFAULT FALSE,
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 5,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  verified_at TIMESTAMP WITH TIME ZONE,
  user_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for otp_verifications table
CREATE INDEX idx_otp_verifications_email ON otp_verifications(email);
CREATE INDEX idx_otp_verifications_otp_code ON otp_verifications(otp_code);
CREATE INDEX idx_otp_verifications_purpose ON otp_verifications(purpose);
CREATE INDEX idx_otp_verifications_expires_at ON otp_verifications(expires_at);
CREATE INDEX idx_otp_verifications_is_verified ON otp_verifications(is_verified);
CREATE INDEX idx_otp_verifications_created_at ON otp_verifications(created_at DESC);

-- Enable RLS for otp_verifications
ALTER TABLE otp_verifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for otp_verifications table
-- Only service role should access this table (backend only)
CREATE POLICY "Service role can manage OTP verifications" 
  ON otp_verifications FOR ALL 
  USING (true) WITH CHECK (true);

-- Trigger to update updated_at on OTP changes
CREATE TRIGGER update_otp_verifications_updated_at
  BEFORE UPDATE ON otp_verifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to cleanup expired OTPs
CREATE OR REPLACE FUNCTION cleanup_expired_otps()
RETURNS void AS $$
BEGIN
  -- Delete expired unverified OTPs
  DELETE FROM otp_verifications WHERE expires_at < NOW() AND is_verified = FALSE;
  -- Delete verified OTPs older than 24 hours
  DELETE FROM otp_verifications 
  WHERE is_verified = TRUE 
  AND verified_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'OTP Verifications table created successfully!';
  RAISE NOTICE 'Supports: signup, login, forgot_password purposes';
END $$;

-- ============================================
-- FINAL SUCCESS MESSAGE
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '==========================================';
  RAISE NOTICE 'Farm2Home Database Schema Complete!';
  RAISE NOTICE 'Tables created:';
  RAISE NOTICE '  - profiles';
  RAISE NOTICE '  - user_addresses';
  RAISE NOTICE '  - categories';
  RAISE NOTICE '  - farmers';
  RAISE NOTICE '  - products';
  RAISE NOTICE '  - product_images';
  RAISE NOTICE '  - orders';
  RAISE NOTICE '  - order_items';
  RAISE NOTICE '  - reviews';
  RAISE NOTICE '  - wishlists';
  RAISE NOTICE '  - cart_items';
  RAISE NOTICE '  - otp_verifications';
  RAISE NOTICE 'All RLS policies enabled';
  RAISE NOTICE '==========================================';
END $$;
