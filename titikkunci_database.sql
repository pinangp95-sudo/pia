-- ============================================================================
-- titikkunci_database.sql
-- Database Full & Final (1 Kali Instalasi) - Bakso Ikan Ali Pangkalpinang
-- MySQL 8.4.3 | Spatial SRID 4326 (POINT & POLYGON)
-- Seluruh data asli dipertahankan tanpa perubahan + kelengkapan fitur QR Scan,
-- riwayat pembelian/pembayaran, pilihan pengantaran, dan data delivery_points.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `titikkunci_database`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `titikkunci_database`;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

-- ----------------------------------------------------------------------------
-- Clean drop in dependency-safe order for 1-shot installation
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `qr_scan_logs`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `delivery_points`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `outlets`;
DROP TABLE IF EXISTS `users`;

-- ----------------------------------------------------------------------------
-- 1. Table `users`
-- Data asli ID 1, 2, 3 dipertahankan 100% tanpa perubahan.
-- Ditambahkan dukungan role OWNER (Pemilik Usaha) pada ID 4.
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `phone_number` varchar(15) NOT NULL,
  `role` enum('CUSTOMER','COURIER','ADMIN','OWNER') NOT NULL DEFAULT 'CUSTOMER',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `phone_number` (`phone_number`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `users` (`user_id`, `full_name`, `phone_number`, `role`, `created_at`) VALUES
(1, 'Sepphia Mawar Gemelli', '085925537523', 'CUSTOMER', '2026-11-02 01:00:00'),
(2, 'Kurir Ali Pangkalpinang', '082188990011', 'COURIER', '2026-11-02 01:00:00'),
(3, 'Admin Dapur Pusat Bakso Ali', '081177665544', 'ADMIN', '2026-11-02 01:00:00'),
(4, 'Ali Pangkalpinang (Pemilik Usaha)', '081271008899', 'OWNER', '2026-11-03 12:15:00');

-- ----------------------------------------------------------------------------
-- 2. Table `outlets`
-- Data asli ID 1, 2, 3 beserta POLYGON SRID 4326 dipertahankan 100%.
-- ----------------------------------------------------------------------------
CREATE TABLE `outlets` (
  `outlet_id` int NOT NULL AUTO_INCREMENT,
  `outlet_name` varchar(100) NOT NULL,
  `address` text NOT NULL,
  `delivery_coverage` polygon NOT NULL SRID 4326,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`outlet_id`),
  SPATIAL KEY `delivery_coverage` (`delivery_coverage`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `outlets` (`outlet_id`, `outlet_name`, `address`, `delivery_coverage`, `created_at`) VALUES
(1, 'Bakso Ikan Ali - Pusat Taman Merdeka', 'Jl. Merdeka No. 12, Pangkalpinang', 0xe610000001030000000100000005000000c976be9f1a875a4060e5d022dbf900c0643bdf4f8d875a40f6285c8fc2f500c0560e2db29d875a40a01a2fdd240601c0ba490c022b875a40d578e926310801c0c976be9f1a875a4060e5d022dbf900c0, '2026-11-02 01:00:00'),
(2, 'Bakso Ikan Ali - Cabang Pasar Pagi', 'Jl. Pasar Pagi No. 45, Pangkalpinang', 0xe6100000010300000001000000050000001f85eb51b8865a40ec51b81e85eb00c0ba490c022b875a404c37894160e500c09eefa7c64b875a40c1caa145b6f300c0105839b4c8865a40f6285c8fc2f500c01f85eb51b8865a40ec51b81e85eb00c0, '2026-11-02 01:00:00'),
(3, 'Bakso Ikan Ali - Cabang Semabung Baru', 'Jl. Tegal No. 386, Kel. Semabung Baru, Kec. Girimaya, Pangkalpinang', 0xe6100000010300000001000000050000008fc2f5285c875a4014ae47e17a1401c02b8716d9ce875a4075931804560e01c00e2db29def875a401f85eb51b81e01c08195438b6c875a40894160e5d02201c08fc2f5285c875a4014ae47e17a1401c0, '2026-11-03 12:06:09');

-- ----------------------------------------------------------------------------
-- 3. Table `products`
-- Data asli ID 1, 2, 3 dipertahankan 100%.
-- ----------------------------------------------------------------------------
CREATE TABLE `products` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `product_name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `category` varchar(50) NOT NULL,
  PRIMARY KEY (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `products` (`product_id`, `product_name`, `price`, `category`) VALUES
(1, 'Bakso Ikan Besar Frozen', 20000.00, 'Siap Saji'),
(2, 'Bakso Ikan Kecil Frozen (Isi 50 Pcs)', 65000.00, 'Frozen Food'),
(3, 'Empiang', 25000.00, 'Olahan');

-- ----------------------------------------------------------------------------
-- 4. Table `delivery_points`
-- Data asli ID 1-5 dipertahankan 100% (point_id, outlet_id, point_code, status, location).
-- Dilengkapi kolom deskripsi lokasi/QR & pengisian titik tambahan ID 6-8.
-- ----------------------------------------------------------------------------
CREATE TABLE `delivery_points` (
  `point_id` int NOT NULL AUTO_INCREMENT,
  `outlet_id` int NOT NULL,
  `point_code` varchar(20) NOT NULL,
  `point_name` varchar(120) NOT NULL DEFAULT 'Titik Antar Bakso Ikan',
  `address_note` varchar(255) NOT NULL DEFAULT 'Kota Pangkalpinang',
  `qr_token` varchar(64) NOT NULL,
  `status` enum('AVAILABLE','DELIVERING','MAINTENANCE') DEFAULT 'AVAILABLE',
  `location` point NOT NULL SRID 4326,
  PRIMARY KEY (`point_id`),
  UNIQUE KEY `point_code` (`point_code`),
  UNIQUE KEY `qr_token` (`qr_token`),
  SPATIAL KEY `location` (`location`),
  KEY `outlet_id` (`outlet_id`),
  CONSTRAINT `fk_points_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`outlet_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `delivery_points` (`point_id`, `outlet_id`, `point_code`, `point_name`, `address_note`, `qr_token`, `status`, `location`) VALUES
(1, 1, 'POS-BIA-01', 'Pos Utama Alun-Alun Taman Merdeka', 'Area Taman Merdeka & Kantor Walikota, Pangkalpinang', 'TITIKKUNCI:POS-BIA-01', 'AVAILABLE', 0xe610000001010000003d62f4dc42875a40b6f5d37fd6fc00c0),
(2, 1, 'POS-BIA-02', 'Pos Simpang Bukit Intan', 'Jl. Soekarno-Hatta Simpang Bukit Intan, Pangkalpinang', 'TITIKKUNCI:POS-BIA-02', 'DELIVERING', 0xe61000000101000000014d840d4f875a40e5d022dbf9fe00c0),
(3, 2, 'POS-BIA-03', 'Pos Dermaga Pasar Pagi', 'Koridor Pasar Pagi & Jl. Trem, Pangkalpinang', 'TITIKKUNCI:POS-BIA-03', 'AVAILABLE', 0xe61000000101000000a52c431ceb865a40925cfe43faed00c0),
(4, 3, 'POS-SMB-01', 'Pos Jl. Tegal Semabung Baru', 'Jl. Tegal No. 386, Semabung Baru, Kec. Girimaya', 'TITIKKUNCI:POS-SMB-01', 'AVAILABLE', 0xe61000000101000000d6c56d3480875a40643bdf4f8d1701c0),
(5, 3, 'POS-SMB-02', 'Pos Bundaran Girimaya', 'Bundaran Girimaya & Akses Bandara Depati Amir', 'TITIKKUNCI:POS-SMB-02', 'AVAILABLE', 0xe61000000101000000cff753e3a5875a40ed9e3c2cd41a01c0),
(6, 1, 'POS-BIA-04', 'Pos Halte RSUD Depati Hamzah', 'Jl. Soekarno-Hatta dekat RSUD Depati Hamzah, Pangkalpinang', 'TITIKKUNCI:POS-BIA-04', 'AVAILABLE', 0xe61000000101000000bada8afd65875a40f90fe9b7af0301c0),
(7, 2, 'POS-PP-02', 'Pos Sentra Kuliner Batin Tikal', 'Kawasan Batin Tikal, Kec. Taman Sari, Pangkalpinang', 'TITIKKUNCI:POS-PP-02', 'AVAILABLE', 0xe610000001010000003b014d840d875a40d122dbf97eea00c0),
(8, 3, 'POS-SMB-03', 'Pos Perumahan Semabung Indah', 'Gerbang Perumahan Semabung Indah, Kec. Girimaya', 'TITIKKUNCI:POS-SMB-03', 'MAINTENANCE', 0xe61000000101000000ebe2361ac0875a405bd3bce3141d01c0);

-- ----------------------------------------------------------------------------
-- 5. Table `orders`
-- Data asli ID 1, 2 dipertahankan 100%.
-- Dilengkapi kolom quantity, tujuan pengantaran, metode bayar, dan jejak scan QR.
-- ----------------------------------------------------------------------------
CREATE TABLE `orders` (
  `order_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `outlet_id` int NOT NULL,
  `point_id` int NOT NULL,
  `product_id` int NOT NULL,
  `quantity` int NOT NULL DEFAULT 1,
  `order_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `total_amount` decimal(10,2) DEFAULT '0.00',
  `payment_status` enum('PENDING','PAID','CANCELLED') DEFAULT 'PENDING',
  `payment_method` enum('QRIS','COD','TRANSFER') NOT NULL DEFAULT 'QRIS',
  `delivery_destination` varchar(255) DEFAULT NULL,
  `delivery_notes` text DEFAULT NULL,
  `qr_scan_code` varchar(64) DEFAULT NULL,
  `scanned_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`order_id`),
  KEY `user_id` (`user_id`),
  KEY `outlet_id` (`outlet_id`),
  KEY `point_id` (`point_id`),
  KEY `fk_orders_product` (`product_id`),
  CONSTRAINT `fk_orders_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`outlet_id`),
  CONSTRAINT `fk_orders_point` FOREIGN KEY (`point_id`) REFERENCES `delivery_points` (`point_id`),
  CONSTRAINT `fk_orders_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `orders` (`order_id`, `user_id`, `outlet_id`, `point_id`, `product_id`, `quantity`, `order_time`, `total_amount`, `payment_status`, `payment_method`, `delivery_destination`, `delivery_notes`, `qr_scan_code`, `scanned_at`) VALUES
(1, 1, 1, 1, 1, 1, '2026-11-02 02:30:00', 85000.00, 'PAID', 'QRIS', 'Taman Merdeka Pangkalpinang', 'Data historis awal transaksi', NULL, NULL),
(2, 1, 3, 3, 1, 1, '2026-11-03 12:10:18', 45000.00, 'PAID', 'QRIS', 'Semabung Baru Pangkalpinang', 'Data historis awal transaksi', NULL, NULL);

-- ----------------------------------------------------------------------------
-- 6. Table `qr_scan_logs`
-- Mencatat setiap kejadian scan QR berhasil oleh pembeli agar riwayat scan
-- terverifikasi secara penuh di level basis data.
-- ----------------------------------------------------------------------------
CREATE TABLE `qr_scan_logs` (
  `scan_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `point_id` int NOT NULL,
  `outlet_id` int NOT NULL,
  `order_id` int DEFAULT NULL,
  `qr_payload` varchar(100) NOT NULL,
  `scanned_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`scan_id`),
  KEY `idx_scan_user` (`user_id`),
  KEY `idx_scan_point` (`point_id`),
  KEY `idx_scan_order` (`order_id`),
  CONSTRAINT `fk_scan_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_scan_point` FOREIGN KEY (`point_id`) REFERENCES `delivery_points` (`point_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_scan_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`outlet_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_scan_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
