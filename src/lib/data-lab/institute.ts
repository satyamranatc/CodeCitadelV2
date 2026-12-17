/** A small institute: five tables and eight students. The practice questions and their answers are written for exactly these rows, so it lives here and not with any notes. */
export const INSTITUTE = `CREATE TABLE teachers (
  id   INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);
CREATE TABLE students (
  id          INT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  city        VARCHAR(50),
  age         INT,
  joined      DATE,
  referred_by INT,
  FOREIGN KEY (referred_by) REFERENCES students(id)
);
CREATE TABLE courses (
  id         INT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL,
  fee        INT,
  teacher_id INT,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);
CREATE TABLE enrollments (
  id          INT PRIMARY KEY,
  student_id  INT NOT NULL,
  course_id   INT NOT NULL,
  enrolled_on DATE,
  marks       INT,
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (course_id)  REFERENCES courses(id)
);
CREATE TABLE payments (
  id         INT PRIMARY KEY,
  student_id INT NOT NULL,
  amount     INT NOT NULL,
  paid_on    DATE,
  method     VARCHAR(10),
  FOREIGN KEY (student_id) REFERENCES students(id)
);

INSERT INTO teachers VALUES (1, 'Anita'), (2, 'Farhan'), (3, 'Joseph');
INSERT INTO students VALUES
  (1, 'Asha',  'Indore', 20, '2026-01-10', NULL),
  (2, 'Ravi',  'Bhopal', 22, '2026-01-15', 1),
  (3, 'Meera', 'Indore', 19, '2026-02-01', 1),
  (4, 'Kabir', 'Ujjain', 24, '2026-02-20', 2),
  (5, 'Neha',  NULL,     21, '2026-03-05', NULL),
  (6, 'Arjun', 'Indore', 23, '2026-03-18', 3),
  (7, 'Sana',  'Bhopal', 20, '2026-04-02', NULL),
  (8, 'Dev',   'Dewas',  22, '2026-04-10', 4);
INSERT INTO courses VALUES
  (1, 'Python',     8000, 1),
  (2, 'SQL',        5000, 2),
  (3, 'Java',       9000, 1),
  (4, 'Web Design', 6000, 3),
  (5, 'Tally',      4000, NULL);
INSERT INTO enrollments VALUES
  (1,  1, 1, '2026-01-12', 82),
  (2,  1, 2, '2026-02-05', 91),
  (3,  2, 1, '2026-01-16', 67),
  (4,  2, 3, '2026-03-01', 55),
  (5,  3, 2, '2026-02-03', 78),
  (6,  3, 4, '2026-02-10', 88),
  (7,  4, 1, '2026-02-22', 45),
  (8,  4, 2, '2026-03-10', NULL),
  (9,  5, 3, '2026-03-06', 73),
  (10, 6, 2, '2026-03-20', 78),
  (11, 6, 1, '2026-04-01', NULL),
  (12, 7, 4, '2026-04-03', 64);
INSERT INTO payments VALUES
  (1,  1, 8000, '2026-01-12', 'UPI'),
  (2,  1, 5000, '2026-02-05', 'UPI'),
  (3,  2, 4000, '2026-01-16', 'Cash'),
  (4,  2, 4000, '2026-02-16', 'UPI'),
  (5,  3, 5000, '2026-02-03', 'Card'),
  (6,  3, 6000, '2026-02-10', 'UPI'),
  (7,  4, 8000, '2026-02-22', 'Cash'),
  (8,  5, 5000, '2026-03-06', 'UPI'),
  (9,  6, 5000, '2026-03-20', 'Card'),
  (10, 7, 6000, '2026-04-03', 'UPI');`;
