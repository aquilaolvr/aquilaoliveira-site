-- EXEMPLO de exportação do banco (formato phpMyAdmin / MySQL).
-- Para usar de verdade: exporte seu banco como "projetos.sql" nesta pasta e rode `npm run projetos`
-- (ou o arquivo .db do SQLite como "projetos.db"). Este arquivo é só modelo e é ignorado.
-- Nomes de coluna aceitos (qualquer um serve, com ou sem acento):
--   titulo | cliente | categoria | tipo | funcao | funcao_en | ano | youtube | arquivo | capa
--   destaque | publicar | status | slug | numero | views | alcance | curtidas | fonte

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
/*!40101 SET NAMES utf8mb4 */;

CREATE TABLE `projetos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `titulo` varchar(200) NOT NULL,
  `cliente` varchar(200) DEFAULT NULL,
  `tipo` varchar(100) DEFAULT NULL COMMENT 'clipe, cobertura, documentário…',
  `funcao` text,
  `ano` varchar(20) DEFAULT NULL,
  `youtube` varchar(255) DEFAULT NULL,
  `arquivo` varchar(255) DEFAULT NULL,
  `destaque` tinyint(1) DEFAULT 0,
  `status` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_titulo` (`titulo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `projetos` (`id`, `titulo`, `cliente`, `tipo`, `funcao`, `ano`, `youtube`, `arquivo`, `destaque`, `status`) VALUES
(1, 'Olodum', 'Olodum', 'clipe', NULL, NULL, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', NULL, 0, 'pronto'),
(2, 'Carnaval Ilê Aiyê 2027', 'Ilê Aiyê', 'cobertura', 'Cobertura com entrega no mesmo dia', '2027', NULL, 'D:\\Projetos\\2027\\ile\\final.mp4', 1, 'editado'),
(3, 'Projeto secreto', 'Cliente X', 'marcas', 'Teste', '2027', NULL, NULL, 0, 'rascunho');
