"""Medidas e orientação das thumbs (sem FFmpeg)."""
import unittest

from worker import thumbs


class OrientacaoTest(unittest.TestCase):
    def test_orientacao(self):
        self.assertEqual(thumbs.orientation_of(1080, 1920), "v")
        self.assertEqual(thumbs.orientation_of(1920, 1080), "h")
        self.assertEqual(thumbs.orientation_of(1080, 1080), "h")

    def test_mesma_proporcao_sem_ampliar(self):
        self.assertEqual(thumbs.fit_size(1920, 1080, 1920), (1920, 1080))
        self.assertEqual(thumbs.fit_size(1080, 1920, 1920), (1080, 1920))
        self.assertEqual(thumbs.fit_size(3840, 2160, 1920), (1920, 1080))
        self.assertEqual(thumbs.fit_size(2160, 3840, 1920), (1080, 1920))
        self.assertEqual(thumbs.fit_size(720, 1280, 1920), (720, 1280))      # vídeo pequeno não é ampliado
        self.assertEqual(thumbs.fit_size(1440, 1800, 1920), (1440, 1800))    # 4:5 (feed do Instagram) continua 4:5
        w, h = thumbs.fit_size(1366, 768, 1000)
        self.assertEqual((w % 2, h % 2), (0, 0))

    def test_rotacao_dos_metadados(self):
        self.assertEqual(thumbs._rotation({"side_data_list": [{"rotation": -90}]}), 270)
        self.assertEqual(thumbs._rotation({"tags": {"rotate": "90"}}), 90)
        self.assertEqual(thumbs._rotation({}), 0)
        self.assertAlmostEqual(thumbs._sar({"sample_aspect_ratio": "64:45"}), 64 / 45)
        self.assertEqual(thumbs._sar({"sample_aspect_ratio": "0:1"}), 1.0)


if __name__ == "__main__":
    unittest.main()
