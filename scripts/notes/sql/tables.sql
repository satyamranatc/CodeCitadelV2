CREATE TABLE items (
  id       INT PRIMARY KEY,
  name     VARCHAR(50) NOT NULL,
  category VARCHAR(20),
  price    INT,
  cost     INT
);
CREATE TABLE customers (
  id         INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  area       VARCHAR(50),
  age        INT,
  joined     DATE,
  invited_by INT,
  FOREIGN KEY (invited_by) REFERENCES customers(id)
);
CREATE TABLE orders (
  id          INT PRIMARY KEY,
  ordered_on  DATE,
  customer_id INT,
  item_id     INT NOT NULL,
  quantity    INT NOT NULL,
  pay_by      VARCHAR(10),
  rating      INT,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (item_id)     REFERENCES items(id)
);
CREATE TABLE sales (
  id       INT PRIMARY KEY,
  sold_on  DATE,
  customer VARCHAR(50),
  item     VARCHAR(50),
  category VARCHAR(20),
  quantity INT,
  price    INT,
  pay_by   VARCHAR(10),
  rating   INT
);

INSERT INTO items VALUES
  (1, 'Masala Chai',   'Drink', 20, 8),
  (2, 'Filter Coffee', 'Drink', 40, 15),
  (3, 'Cold Coffee',   'Drink', 80, 35),
  (4, 'Samosa',        'Snack', 15, 6),
  (5, 'Poha',          'Snack', 30, 12),
  (6, 'Cookie',        'Snack', 25, 10),
  (7, 'Green Tea',     'Drink', 35, 14);
INSERT INTO customers VALUES
  (1, 'Asha',  'Palasia',     20, '2026-01-03', NULL),
  (2, 'Ravi',  'Rajwada',     34, '2026-01-05', 1),
  (3, 'Meera', 'Palasia',     27, '2026-01-12', 1),
  (4, 'Kabir', 'Bhawarkua',   22, '2026-02-02', 2),
  (5, 'Neha',  NULL,          29, '2026-02-14', NULL),
  (6, 'Arjun', 'Palasia',     41, '2026-02-20', 3),
  (7, 'Sana',  'Rajwada',     20, '2026-03-08', NULL),
  (8, 'Dev',   'Vijay Nagar', 25, '2026-03-25', 4);
INSERT INTO orders VALUES
  (1,  '2026-01-05', 1,    1, 2, 'UPI',  5),
  (2,  '2026-01-05', 2,    4, 4, 'Cash', 4),
  (3,  '2026-01-12', 3,    2, 1, 'UPI',  5),
  (4,  '2026-01-18', 1,    6, 2, 'UPI',  4),
  (5,  '2026-01-18', NULL, 1, 1, 'Cash', NULL),
  (6,  '2026-01-26', 2,    1, 3, 'UPI',  4),
  (7,  '2026-02-02', 4,    3, 1, 'Card', 3),
  (8,  '2026-02-07', 3,    5, 2, 'UPI',  5),
  (9,  '2026-02-09', 1,    1, 2, 'UPI',  5),
  (10, '2026-02-14', 5,    3, 2, 'Card', 4),
  (11, '2026-02-14', 5,    6, 2, 'Card', NULL),
  (12, '2026-02-20', NULL, 4, 6, 'Cash', NULL),
  (13, '2026-02-21', 6,    2, 2, 'UPI',  2),
  (14, '2026-03-02', 2,    1, 2, 'UPI',  4),
  (15, '2026-03-07', 3,    3, 1, 'UPI',  5),
  (16, '2026-03-08', 7,    1, 1, 'Cash', 4),
  (17, '2026-03-08', 7,    4, 2, 'Cash', 3),
  (18, '2026-03-14', 4,    5, 1, 'UPI',  NULL),
  (19, '2026-03-15', 1,    2, 2, 'UPI',  5),
  (20, '2026-03-21', 6,    1, 4, 'Card', 4);
INSERT INTO sales
SELECT o.id, o.ordered_on, c.name, i.name, i.category, o.quantity, i.price, o.pay_by, o.rating
FROM orders o
JOIN items i ON i.id = o.item_id
LEFT JOIN customers c ON c.id = o.customer_id;
