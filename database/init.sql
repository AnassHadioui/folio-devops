SET NAMES utf8mb4;

CREATE TABLE books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    author VARCHAR(100) NOT NULL,
    category VARCHAR(40) NOT NULL,
    description VARCHAR(350) NOT NULL,
    cover VARCHAR(24) NOT NULL,
    copies SMALLINT UNSIGNED NOT NULL CHECK (copies > 0)
) ENGINE=InnoDB CHARACTER SET utf8mb4;

CREATE TABLE reservations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    book_id INT NOT NULL,
    reader VARCHAR(100) NOT NULL,
    status ENUM('reserved', 'collected', 'returned', 'cancelled') NOT NULL DEFAULT 'reserved',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (book_id) REFERENCES books(id),
    INDEX book_status (book_id, status)
) ENGINE=InnoDB CHARACTER SET utf8mb4;

INSERT INTO books (title, author, category, description, cover, copies) VALUES
('Dune', 'Frank Herbert', 'Science-fiction', 'Sur Arrakis, une planète désertique, le contrôle d’une épice rare décide du destin des grandes maisons.', 'sand', 1),
('Fondation', 'Isaac Asimov', 'Science-fiction', 'Un mathématicien prévoit la chute de l’Empire galactique et cherche à préserver ses connaissances.', 'orbit', 3),
('Le Hobbit', 'J. R. R. Tolkien', 'Fantasy', 'Un voyage inattendu mène Bilbo et une compagnie de nains jusqu’à la montagne du dragon Smaug.', 'fern', 2),
('L’Alchimiste', 'Paulo Coelho', 'Roman', 'Un jeune berger traverse le désert à la recherche d’un trésor annoncé par un rêve.', 'clay', 2),
('Fahrenheit 451', 'Ray Bradbury', 'Science-fiction', 'Dans une société où les livres sont brûlés, un pompier commence à remettre en question son rôle.', 'flame', 1),
('Piranèse', 'Susanna Clarke', 'Fantasy', 'Les marées traversent les salles d’une maison sans fin. Son habitant en explore patiemment les mystères.', 'tide', 2),
('Une chambre à soi', 'Virginia Woolf', 'Essai', 'Une réflexion sur les conditions matérielles qui permettent aux femmes d’écrire et de créer.', 'mauve', 2),
('Les Villes invisibles', 'Italo Calvino', 'Roman', 'Marco Polo décrit à l’empereur des villes imaginaires qui interrogent notre manière d’habiter le monde.', 'ink', 3);

INSERT INTO reservations (book_id, reader, status) VALUES
(5, 'Salma Idrissi', 'collected'),
(2, 'Yassine Amrani', 'reserved');
