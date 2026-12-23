import csv
import importlib.util
import unittest
from pathlib import Path

path = Path(__file__).with_name("convert-openfootball-2024-25.py")
spec = importlib.util.spec_from_file_location("openfootball_converter", path)
converter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(converter)


class ConversionTests(unittest.TestCase):
    def test_penalties_are_separate_from_score_after_extra_time(self):
        source = """# Matches    1
▪ Round 1
  Tue Jul 9 2024
    A (AAA) v B (BBB) 5-6 pen. 1-2 a.e.t. (0-1, 0-0)
"""
        row = converter.parse(source, "clq")[0]
        self.assertEqual((row["home_score"], row["away_score"]), ("1", "2"))
        self.assertEqual((row["home_penalties"], row["away_penalties"]), ("5", "6"))
        self.assertEqual((row["extra_time"], row["result_status"]), ("reported", "reported"))

    def test_awarded_results_are_not_classified_as_played(self):
        source = "# Matches    1\n▪ Round 2\n  Thu Jul 25\n  A (AAA) v B (BBB) 0-3 [awarded]\n"
        self.assertEqual(converter.parse(source, "confq")[0]["result_status"], "awarded")

    def test_rejects_unrecognised_lines_and_count_mismatches(self):
        with self.assertRaises(ValueError):
            converter.parse("# Matches    1\n▪ Round 1\n  Tue Jul 9\n  A (AAA) v B (BBB) postponed\n", "cl")
        with self.assertRaises(ValueError):
            converter.parse("# Matches    1\n", "cl")

    def test_retained_export_matches_all_source_rows(self):
        rows = [row for name in converter.FILES for row in
                converter.parse((converter.SOURCE / f"{name}.txt").read_text(encoding="utf-8"), name)]
        with converter.OUTPUT.open(encoding="utf-8", newline="") as output:
            self.assertEqual(rows, list(csv.DictReader(output)))
        self.assertEqual(len(rows), 957)
        return_leg = next(row for row in rows
                          if row["home_club"] == "KF Ballkani"
                          and row["away_club"] == "UE Santa Coloma")
        self.assertEqual((return_leg["home_score"], return_leg["away_score"],
                          return_leg["home_penalties"], return_leg["away_penalties"]),
                         ("1", "2", "5", "6"))


if __name__ == "__main__":
    unittest.main()
