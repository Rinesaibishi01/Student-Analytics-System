-- Krijuar me "npm run schema". Tabelat krijohen automatikisht nga "npm run setup".

CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `firstname` varchar(60) NOT NULL,
  `lastname` varchar(60) NOT NULL,
  `email` varchar(120) NOT NULL,
  `password_hash` varchar(100) NOT NULL,
  `role` enum('admin','student','professor') NOT NULL DEFAULT 'student',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `departments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `emri_departamentit` varchar(120) NOT NULL,
  `shkurtesa` varchar(10) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_departments_emri` (`emri_departamentit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `semesters` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `emertimi` varchar(60) NOT NULL,
  `viti_akademik` varchar(9) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_semesters` (`emertimi`,`viti_akademik`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `students` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `numri_studentit` varchar(20) NOT NULL,
  `programi` varchar(100) NOT NULL,
  `viti_studimit` int(11) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_students_user` (`user_id`),
  UNIQUE KEY `uq_students_numri` (`numri_studentit`),
  CONSTRAINT `students_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `professors` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `department_id` int(11) DEFAULT NULL,
  `telefoni` varchar(30) DEFAULT NULL,
  `universiteti` varchar(120) DEFAULT NULL,
  `adresa` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_professors_user` (`user_id`),
  KEY `department_id` (`department_id`),
  CONSTRAINT `professors_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `professors_ibfk_2` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `courses` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `kodi` varchar(20) NOT NULL,
  `emertimi` varchar(120) NOT NULL,
  `pershkrimi` text DEFAULT NULL,
  `kredite` int(11) NOT NULL,
  `kapaciteti` int(11) NOT NULL,
  `professor_id` int(11) DEFAULT NULL,
  `semester_id` int(11) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_courses_kodi` (`kodi`),
  KEY `professor_id` (`professor_id`),
  KEY `semester_id` (`semester_id`),
  CONSTRAINT `courses_ibfk_1` FOREIGN KEY (`professor_id`) REFERENCES `professors` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `courses_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `enrollments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `data_regjistrimit` datetime NOT NULL,
  `statusi` enum('active','completed') NOT NULL DEFAULT 'active',
  `nota` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_enrollment` (`student_id`,`course_id`),
  KEY `ix_enrollments_course_status` (`course_id`,`statusi`),
  CONSTRAINT `enrollments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `enrollments_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `assessments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `enrollment_id` int(11) NOT NULL,
  `lloji` enum('Kuiz','Detyrë','Projekt','Provim') NOT NULL,
  `pike` decimal(5,2) NOT NULL,
  `komenti` varchar(255) DEFAULT NULL,
  `data` date NOT NULL,
  PRIMARY KEY (`id`),
  KEY `enrollment_id` (`enrollment_id`),
  CONSTRAINT `assessments_ibfk_1` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `waiting_lists` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `data_aplikimit` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_waiting` (`student_id`,`course_id`),
  KEY `course_id` (`course_id`),
  CONSTRAINT `waiting_lists_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `waiting_lists_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `schedules` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `course_id` int(11) NOT NULL,
  `dita` enum('E Hënë','E Martë','E Mërkurë','E Enjte','E Premte') NOT NULL,
  `ora_fillimit` time NOT NULL,
  `ora_mbarimit` time NOT NULL,
  `salla` varchar(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `course_id` (`course_id`),
  CONSTRAINT `schedules_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `announcements` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `course_id` int(11) NOT NULL,
  `titulli` varchar(150) NOT NULL,
  `permbajtja` text NOT NULL,
  `data_postimit` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `course_id` (`course_id`),
  CONSTRAINT `announcements_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `enrollment_events` (
  `event_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `type` enum('requested','enrolled','rejected','dropped','graded') NOT NULL,
  `student_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `description` varchar(255) NOT NULL,
  `occurred_at` datetime(3) NOT NULL,
  PRIMARY KEY (`event_id`),
  KEY `ix_events_time` (`occurred_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `enrollment_facts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `source` enum('csv','db') NOT NULL,
  `student_no` varchar(20) NOT NULL,
  `program` varchar(100) NOT NULL,
  `study_year` int(11) NOT NULL,
  `course_code` varchar(20) NOT NULL,
  `course_name` varchar(120) NOT NULL,
  `credits` int(11) NOT NULL,
  `capacity` int(11) NOT NULL,
  `academic_year` varchar(9) NOT NULL,
  `season` enum('Dimëror','Veror') NOT NULL,
  `enrolled_at` date NOT NULL,
  `grade` int(11) DEFAULT NULL,
  `status` enum('active','completed') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_fact` (`student_no`,`course_code`,`academic_year`,`season`),
  KEY `ix_facts_year_course` (`academic_year`,`season`,`course_code`,`grade`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `course_stats` (
  `course_code` varchar(20) NOT NULL,
  `academic_year` varchar(9) NOT NULL,
  `season` enum('Dimëror','Veror') NOT NULL,
  `course_name` varchar(120) NOT NULL,
  `capacity` int(11) NOT NULL,
  `enrolled` int(11) NOT NULL,
  `active_count` int(11) NOT NULL,
  `avg_grade` decimal(4,2) DEFAULT NULL,
  `pass_rate` decimal(5,4) DEFAULT NULL,
  `fill_rate` decimal(6,4) NOT NULL,
  PRIMARY KEY (`course_code`,`academic_year`,`season`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `etl_runs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `started_at` datetime NOT NULL,
  `source_name` varchar(120) NOT NULL,
  `rows_read` int(11) NOT NULL,
  `rows_valid` int(11) NOT NULL,
  `rows_rejected` int(11) NOT NULL,
  `rows_duplicate` int(11) NOT NULL,
  `rows_from_db` int(11) NOT NULL,
  `duration_ms` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `etl_rejects` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `run_id` int(11) NOT NULL,
  `line_no` int(11) NOT NULL,
  `reason` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `run_id` (`run_id`),
  CONSTRAINT `etl_rejects_ibfk_1` FOREIGN KEY (`run_id`) REFERENCES `etl_runs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
