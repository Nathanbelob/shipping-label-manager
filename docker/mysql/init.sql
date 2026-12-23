CREATE DATABASE IF NOT EXISTS `shipping_labels` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `shipping_labels_test` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON `shipping_labels`.* TO 'laravel'@'%';
GRANT ALL PRIVILEGES ON `shipping_labels_test`.* TO 'laravel'@'%';

FLUSH PRIVILEGES;
