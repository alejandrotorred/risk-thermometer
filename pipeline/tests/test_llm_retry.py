"""Tests for llm_client's retry budget (no network, no key). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest
from unittest import mock

import llm_client
from google.genai import errors


def busy():
    return errors.APIError(503, {"error": {"message": "overloaded", "status": "UNAVAILABLE"}})


def slow_down():
    return errors.APIError(429, {"error": {"message": "per minute", "status": "RESOURCE_EXHAUSTED"}})


class FakeModels:
    def __init__(self, fails, error=busy):
        self.fails, self.calls, self.error = fails, 0, error

    def generate_content(self, **_):
        self.calls += 1
        if self.calls <= self.fails:
            raise self.error()
        return "ok"


class RetryBudget(unittest.TestCase):
    def run_with(self, fails, budget, already=0, error=busy):
        models = FakeModels(fails, error)
        client = mock.Mock(models=models)
        sleeps = []
        with mock.patch.object(llm_client, "_get_client", return_value=client), \
             mock.patch.object(llm_client, "MAX_RETRY_WAIT", budget), \
             mock.patch.object(llm_client, "_waited", already), \
             mock.patch.object(llm_client.time, "sleep", sleeps.append):
            try:
                return llm_client._generate("m", "hi", None), sleeps, models.calls
            except llm_client.LLMBusyError:
                return "busy", sleeps, models.calls

    def test_short_hiccup_is_retried(self):
        self.assertEqual(self.run_with(fails=1, budget=180), ("ok", [15], 2))

    def test_budget_used_up_stops_at_once(self):
        self.assertEqual(self.run_with(fails=3, budget=180, already=170), ("busy", [], 1))

    def test_budget_caps_the_waits(self):
        # 15 + 30 = 45 fits a 50 s budget; the third wait (45 s) would not.
        self.assertEqual(self.run_with(fails=3, budget=50), ("busy", [15, 30], 3))

    def test_many_short_hiccups_in_one_run(self):
        # A long labelling run: 25 separate calls each meet one 503. The waits add up to 375 s,
        # over the 180 s default but inside the 600 s the nightly 10-K step allows.
        def run(budget):
            models = FakeModels(0)
            with mock.patch.object(llm_client, "_get_client", return_value=mock.Mock(models=models)), \
                 mock.patch.object(llm_client, "MAX_RETRY_WAIT", budget), \
                 mock.patch.object(llm_client, "_waited", 0), \
                 mock.patch.object(llm_client.time, "sleep"):
                for _ in range(25):
                    models.fails = models.calls + 1  # the next request fails once
                    llm_client._generate("m", "hi", None)

        run(600)
        with self.assertRaises(llm_client.LLMBusyError):
            run(180)

    def test_per_minute_limit_ignores_the_budget(self):
        # Labelling batches hit 429 often; those waits must not stop the run.
        self.assertEqual(self.run_with(fails=2, budget=180, already=180, error=slow_down),
                         ("ok", [15, 30], 3))


if __name__ == "__main__":
    unittest.main()
