"""Tests for interview_questions.py (no AI, no database).

Run:
    uv run python -m unittest discover -s pipeline -p "test_*.py"
"""

import unittest

from interview_questions import build_prompt, check_answer, fix_spanish_marks, inputs_hash

LINES = [
    {"topic": "laws", "name": "Laws", "en": "Nvidia could lose sales in China because of US export rules.", "new": True},
    {"topic": "supply-chain", "name": "Supply chain", "en": "Nvidia depends on a few factories in Taiwan for its 3 main chips.", "new": False},
    {"topic": "competition", "name": "Competition", "en": "Rivals could build cheaper AI chips.", "new": False},
]


def q(topic, en, es):
    return {"topic": topic, "en": en, "es": es}


GOOD_EN = "Your annual report mentions export rules for China. How does that change plans for my team?"
GOOD_ES = "Su informe anual menciona reglas de exportación a China. ¿Cómo cambia eso los planes de mi equipo?"


class InterviewQuestionsTest(unittest.TestCase):
    def test_keeps_good_questions_each_topic_once(self):
        answer = {"questions": [
            q("laws", GOOD_EN, GOOD_ES),
            q("laws", GOOD_EN, GOOD_ES),  # same topic twice
            q("supply-chain", "The report says you rely on 3 main chips from Taiwan. How is the team preparing?",
              "El informe dice que dependen de 3 chips principales de Taiwán. ¿Cómo se prepara el equipo?"),
        ]}
        kept = check_answer(answer, LINES)
        assert [k["topic"] for k in kept] == ["laws", "supply-chain"]


    def test_rejects_bad_questions(self):
        bad = {"questions": [
            q("weather", GOOD_EN, GOOD_ES),  # topic not sent
            q("laws", GOOD_EN.rstrip("?") + ".", GOOD_ES),  # not a question
            q("laws", GOOD_EN, GOOD_ES.replace("¿", "")),  # Spanish without the opening mark
            q("laws", GOOD_EN, "¿¿" + GOOD_ES),  # marks that don't balance
            q("laws", GOOD_EN.replace("my team", "our team"), GOOD_ES),  # talks as an employee
            q("laws", GOOD_EN, GOOD_ES.replace("mi equipo", "nuestro equipo")),  # same, in Spanish
            q("supply-chain", "Will the 7 new factories in Taiwan be ready this year for my team, do you think?",
              "¿Estarán listas este año las 7 fábricas nuevas de Taiwán para mi equipo, según usted?"),  # 7 is invented
            q("competition", "Should I buy shares now that rivals build cheaper AI chips, in your view?",
              "¿Debería comprar acciones ahora que los rivales hacen chips de IA más baratos, en su opinión?"),  # share talk
            q("competition", "Why?", "¿Por qué?"),  # too short
        ]}
        assert check_answer(bad, LINES) == []
        us = q("laws", "Your report mentions US export rules for China. How does that change plans for my team?", GOOD_ES)
        self.assertEqual(len(check_answer({"questions": [us]}, LINES)), 1)  # "US" the country is fine
        assert check_answer("not json", LINES) == []
        assert check_answer({"questions": "x"}, LINES) == []


    def test_prompt_marks_new_and_hash_follows_lines(self):
        p = build_prompt("Nvidia", LINES)
        assert '"laws" (Laws) [NEW]' in p and '"competition" (Competition):' in p
        changed = [dict(LINES[0], en="Other text."), *LINES[1:]]
        assert inputs_hash(LINES) == inputs_hash([dict(x) for x in LINES])
        assert inputs_hash(LINES) != inputs_hash(changed)

    def test_fix_spanish_marks_only_when_clear(self):
        self.assertEqual(fix_spanish_marks("¿" + GOOD_ES), GOOD_ES)
        self.assertEqual(fix_spanish_marks("¿Cómo afecta eso al equipo?"), "¿Cómo afecta eso al equipo?")
        self.assertEqual(len(check_answer({"questions": [q("laws", GOOD_EN, "¿" + GOOD_ES)]}, LINES)), 1)
