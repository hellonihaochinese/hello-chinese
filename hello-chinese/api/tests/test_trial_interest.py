import unittest
from services.trial_interest import normalize_trial_interest

class TrialInterestTest(unittest.TestCase):
    def valid(self):
        return {"parentName":"Test Parent", "email":"parent@example.com",
                "childName":"Test Child", "age":"7", "program":"dc-the-yard"}
    def test_valid_undated(self):
        result = normalize_trial_interest(self.valid())
        self.assertEqual(result["trialPreference"], "DC East Market (The Yard)")
        self.assertEqual(result["trialDateLabel"], "To be arranged — not yet confirmed")
        self.assertNotIn("trialDate", result)
    def test_invalid_payload(self):
        for arg in [None, [], {"age":"-3"}, self.valid() | {"program":"invalid"},
                    self.valid() | {"email":"invalid"}, self.valid() | {"age":"19"},
                    self.valid() | {"notes":"a"*1001}, self.valid() | {"parentName":"  "}]:
            with self.subTest(arg=arg), self.assertRaises(ValueError):
                normalize_trial_interest(arg)
    def test_all_campuses_and_personalized(self):
        for program in ["georgetown","silver-spring","rockville","online-group","online-private","in-person-chinese","in-person-math","unsure"]:
            self.assertEqual(normalize_trial_interest(self.valid() | {"program":program})["type"], "trial-interest")
if __name__ == "__main__":
    unittest.main()
