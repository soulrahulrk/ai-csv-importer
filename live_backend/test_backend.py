"""Run with python -m unittest test_backend from live_backend."""

import unittest
from core.analysis import WORKFLOWS


class Backend(unittest.TestCase):
    def test_example(self):
        result = WORKFLOWS["csv"](
            {"app": "csv", "csv": "Name,Mail\nA,a@example.org\nB,a@example.org"}
        )
        for key, value in {
            "rejected": [{"row": 3, "reason": "Duplicate contact"}]
        }.items():
            self.assertEqual(result[key], value)

    def test_empty(self):
        with self.assertRaises(ValueError):
            WORKFLOWS["csv"]({})
