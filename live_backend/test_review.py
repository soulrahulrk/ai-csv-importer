import unittest
from core.analysis import leads


class ContactTests(unittest.TestCase):
    def test_date_and_order_ids_are_not_phones(self):
        cleaned = leads({"csv": "Name,Date,Order ID\nA,2026-01-22,5234798080"})
        self.assertNotIn("phone", cleaned["mapping"])
        self.assertEqual(cleaned["records"], [])
        self.assertEqual(len(cleaned["rejected"]), 1)

    def test_tsv_trailing_cell_and_quotes(self):
        for raw in [
            '"Surname, given, initial";Mail;City\nA;a@example.org;',
            "Name\tMail\tCity\nA\ta@example.org\t",
        ]:
            self.assertEqual(
                leads({"csv": raw})["records"][0]["email"], "a@example.org"
            )
        with self.assertRaises(ValueError):
            leads({"csv": "Email,email\nx,y"})

    def test_cleanup_reports_dropped_fields(self):
        result = leads(
            {"csv": "Mail,Phone\na@example.org,2024-02-20\nA@example.org,\n,z"}
        )
        self.assertEqual(result["records"][0]["phone"], "")
        self.assertIn("Invalid phone", result["issues"][0]["detail"])
        self.assertEqual(result["issues"][1], dict(row=3, detail="Matches record 2"))
