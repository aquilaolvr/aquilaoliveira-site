import unittest

from worker.metricas import mescla


class Mescla(unittest.TestCase):
    def test_numero_so_sobe(self):
        r = mescla({"views": 500, "curtidas": "10"}, {"views": 400, "curtidas": 12}, "YouTube", "t")
        self.assertEqual(r["views"], 500)
        self.assertEqual(r["curtidas"], 12)
        self.assertEqual(r["fonte"], "YouTube")
        self.assertEqual(r["atualizado_em"], "t")

    def test_sem_numeros_nao_grava(self):
        self.assertIsNone(mescla({"views": 1}, {}, "Instagram", "t"))

    def test_preenche_novo(self):
        r = mescla({}, {"views": 7, "alcance": 5}, "Instagram", "t")
        self.assertEqual((r["views"], r["alcance"]), (7, 5))


if __name__ == "__main__":
    unittest.main()
