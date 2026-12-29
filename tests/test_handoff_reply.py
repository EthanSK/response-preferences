"""Desktop reply regression for a completion sent after a handoff."""
import importlib.util
from pathlib import Path
import subprocess
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/check-reply.py'
spec = importlib.util.spec_from_file_location('handoff_checker', SCRIPT)
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)


class HandoffReplies(unittest.TestCase):
    def setUp(self):
        reminder, _ = checker.rainbow_quotes.render('Please add an expandable list.', 'markdown', start_index=0)
        self.context = '> **In response to:** You asked to track every small request as the work changes.'
        self.reminder = reminder
        self.answer = r'\(\huge\text{⮑}\) \(\underline{\textsf{The list is ready}}\).'
        self.block = self.context + '\n>\n' + reminder + '\n\n' + self.answer

    def test_whole_completion_and_corrected_draft(self):
        footer = '\n\n' + r'\(\huge\text{👉}\) \(\underline{\textsf{Expand the list below}}\).'
        bad = r'\(\huge\text{✅}\) \(\textsf{\color{#22c55e}Implemented and published.}\)'
        for body, options, code in [(bad, [], 1), (self.block, [], 0), (bad, ['--notice-only'], 0)]:
            result = subprocess.run(['python3', '-B', str(SCRIPT), '/dev/stdin', *options],
                                    input=body+footer, text=True, capture_output=True)
            self.assertEqual(code, result.returncode, result.stderr + result.stdout)
            if code:
                self.assertIn('Missing direct answer', result.stdout)

    def test_every_answer_needs_the_complete_continuous_quote(self):
        self.assertFalse(checker.direct_reply_errors(self.block + '\n\n---\n\n' + self.block))
        for damaged in (self.block.replace(self.reminder, '> Please add an expandable list.'),
                        self.block.replace(self.reminder, '> `' + self.reminder + '`'),
                        self.block.replace(self.context, '>'),
                        self.block.replace('\n>\n', '\n\n'),
                        self.block.replace('\n>\n', '\n'),
                        self.answer):
            with self.subTest(damaged=damaged):
                self.assertTrue(checker.direct_reply_errors(self.block + '\n\n---\n\n' + damaged))

    def test_actual_updates_and_quoted_examples(self):
        self.assertFalse(checker.direct_reply_errors('🐌 Checking the build.', require_answer=False))
        self.assertTrue(checker.direct_reply_errors(self.answer, require_answer=False))
        self.assertTrue(checker.direct_reply_errors('~~~\n' + self.block + '\n~~~'))
        self.assertTrue(checker.direct_reply_errors('> ' + self.answer))
