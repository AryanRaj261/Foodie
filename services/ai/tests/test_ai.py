"""Stdlib unit tests for the local-demo Foodie AI service."""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from pydantic import ValidationError  # noqa: E402
from app.schemas import SearchRequest, SupportRequest  # noqa: E402
from rag.response_generation import generate_answer  # noqa: E402
from rag.semantic_retrieval import retrieve  # noqa: E402
from recommendations.inference import recommend  # noqa: E402


class TestRecommendations(unittest.TestCase):
    def test_ranks_by_tag_overlap_and_respects_budget(self):
        recs = recommend("spicy paneer", budget=400)
        self.assertGreater(len(recs), 0)
        self.assertEqual(recs[0]["name"], "Chilli crisp momos")
        self.assertTrue(all(int(item["price"]) <= 400 for item in recs))

    def test_empty_result_when_budget_too_low(self):
        self.assertEqual(recommend("spicy", budget=100), [])


class TestRagRetrieval(unittest.TestCase):
    def test_strips_punctuation_when_matching(self):
        hits = retrieve("Can my order be cancelled?")
        self.assertGreaterEqual(len(hits), 1)
        self.assertIn("cancelled", hits[0]["content"].lower())

    def test_no_match_returns_honest_fallback(self):
        hits = retrieve("zzzqqq unrelated")
        self.assertEqual(hits, [])
        self.assertIn("could not find", generate_answer("zzzqqq", hits).lower())


class TestSchemas(unittest.TestCase):
    def test_rejects_negative_budget(self):
        with self.assertRaises(ValidationError):
            SearchRequest(query="ok", budget=-10)

    def test_rejects_empty_question(self):
        with self.assertRaises(ValidationError):
            SupportRequest(question="")


if __name__ == "__main__":
    unittest.main()
