-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Nov 03, 2026 at 12:12 PM
-- Server version: 8.4.3
-- PHP Version: 8.3.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `bakso_ikan`
--

-- --------------------------------------------------------

--
-- Table structure for table `delivery_points`
--

CREATE TABLE `delivery_points` (
  `point_id` int NOT NULL,
  `outlet_id` int NOT NULL,
  `point_code` varchar(20) NOT NULL,
  `status` enum('AVAILABLE','DELIVERING','MAINTENANCE') DEFAULT 'AVAILABLE',
  `location` point NOT NULL SRID 4326
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `delivery_points`
--

INSERT INTO `delivery_points` (`point_id`, `outlet_id`, `point_code`, `status`, `location`) VALUES
(1, 1, 'POS-BIA-01', 'AVAILABLE', 0xe610000001010000003d62f4dc42875a40b6f5d37fd6fc00c0),
(2, 1, 'POS-BIA-02', 'DELIVERING', 0xe61000000101000000014d840d4f875a40e5d022dbf9fe00c0),
(3, 2, 'POS-BIA-03', 'AVAILABLE', 0xe61000000101000000a52c431ceb865a40925cfe43faed00c0),
(4, 3, 'POS-SMB-01', 'AVAILABLE', 0xe61000000101000000d6c56d3480875a40643bdf4f8d1701c0),
(5, 3, 'POS-SMB-02', 'AVAILABLE', 0xe61000000101000000cff753e3a5875a40ed9e3c2cd41a01c0);

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `order_id` int NOT NULL,
  `user_id` int NOT NULL,
  `outlet_id` int NOT NULL,
  `point_id` int NOT NULL,
  `product_id` int NOT NULL,
  `order_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `total_amount` decimal(10,2) DEFAULT '0.00',
  `payment_status` enum('PENDING','PAID','CANCELLED') DEFAULT 'PENDING'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`order_id`, `user_id`, `outlet_id`, `point_id`, `product_id`, `order_time`, `total_amount`, `payment_status`) VALUES
(1, 1, 1, 1, 1, '2026-11-02 02:30:00', 85000.00, 'PAID'),
(2, 1, 3, 3, 1, '2026-11-03 12:10:18', 45000.00, 'PAID');

-- --------------------------------------------------------

--
-- Table structure for table `outlets`
--

CREATE TABLE `outlets` (
  `outlet_id` int NOT NULL,
  `outlet_name` varchar(100) NOT NULL,
  `address` text NOT NULL,
  `delivery_coverage` polygon NOT NULL SRID 4326,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `outlets`
--

INSERT INTO `outlets` (`outlet_id`, `outlet_name`, `address`, `delivery_coverage`, `created_at`) VALUES
(1, 'Bakso Ikan Ali - Pusat Taman Merdeka', 'Jl. Merdeka No. 12, Pangkalpinang', 0xe610000001030000000100000005000000c976be9f1a875a4060e5d022dbf900c0643bdf4f8d875a40f6285c8fc2f500c0560e2db29d875a40a01a2fdd240601c0ba490c022b875a40d578e926310801c0c976be9f1a875a4060e5d022dbf900c0, '2026-11-02 01:00:00'),
(2, 'Bakso Ikan Ali - Cabang Pasar Pagi', 'Jl. Pasar Pagi No. 45, Pangkalpinang', 0xe6100000010300000001000000050000001f85eb51b8865a40ec51b81e85eb00c0ba490c022b875a404c37894160e500c09eefa7c64b875a40c1caa145b6f300c0105839b4c8865a40f6285c8fc2f500c01f85eb51b8865a40ec51b81e85eb00c0, '2026-11-02 01:00:00'),
(3, 'Bakso Ikan Ali - Cabang Semabung Baru', 'Jl. Tegal No. 386, Kel. Semabung Baru, Kec. Girimaya, Pangkalpinang', 0xe6100000010300000001000000050000008fc2f5285c875a4014ae47e17a1401c02b8716d9ce875a4075931804560e01c00e2db29def875a401f85eb51b81e01c08195438b6c875a40894160e5d02201c08fc2f5285c875a4014ae47e17a1401c0, '2026-11-03 12:06:09');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `product_id` int NOT NULL,
  `product_name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `category` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`product_id`, `product_name`, `price`, `category`) VALUES
(1, 'Bakso Ikan Besar Frozen', 20000.00, 'Siap Saji'),
(2, 'Bakso Ikan Kecil Frozen (Isi 50 Pcs)', 65000.00, 'Frozen Food'),
(3, 'Empiang', 25000.00, 'Olahan');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `phone_number` varchar(15) NOT NULL,
  `role` enum('CUSTOMER','COURIER','ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `full_name`, `phone_number`, `role`, `created_at`) VALUES
(1, 'Sepphia Mawar Gemelli', '085925537523', 'CUSTOMER', '2026-11-02 01:00:00'),
(2, 'Kurir Ali Pangkalpinang', '082188990011', 'COURIER', '2026-11-02 01:00:00'),
(3, 'Admin Dapur Pusat Bakso Ali', '081177665544', 'ADMIN', '2026-11-02 01:00:00');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `delivery_points`
--
ALTER TABLE `delivery_points`
  ADD PRIMARY KEY (`point_id`),
  ADD UNIQUE KEY `point_code` (`point_code`),
  ADD SPATIAL KEY `location` (`location`),
  ADD KEY `outlet_id` (`outlet_id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`order_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `outlet_id` (`outlet_id`),
  ADD KEY `point_id` (`point_id`),
  ADD KEY `fk_orders_product` (`product_id`);

--
-- Indexes for table `outlets`
--
ALTER TABLE `outlets`
  ADD PRIMARY KEY (`outlet_id`),
  ADD SPATIAL KEY `delivery_coverage` (`delivery_coverage`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`product_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `phone_number` (`phone_number`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `delivery_points`
--
ALTER TABLE `delivery_points`
  MODIFY `point_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `order_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `outlets`
--
ALTER TABLE `outlets`
  MODIFY `outlet_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `product_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `delivery_points`
--
ALTER TABLE `delivery_points`
  ADD CONSTRAINT `fk_points_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`outlet_id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`outlet_id`),
  ADD CONSTRAINT `fk_orders_point` FOREIGN KEY (`point_id`) REFERENCES `delivery_points` (`point_id`),
  ADD CONSTRAINT `fk_orders_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
