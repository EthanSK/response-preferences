import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import tasks


class TaskTests(unittest.TestCase):
    def test_effort_is_independent_of_completion(self):
        events = []
        for state in tasks.STATES:
            tasks.update(events, [[state, state, 10, 'Checked the file', 'Export']], 'turn', 'Example')
        view = tasks.markdown(tasks.history(events))
        self.assertEqual(view.count('10 out of 10 effort'), len(tasks.STATES))
        self.assertEqual(view.count('👍 ✅'), 1)
        self.assertIn('1 of 7 done', view)
        self.assertIn('I, Example, hereby certify that I completed this task to the best of my abilities.', view)

    def test_reopen_and_reassign(self):
        rows = tasks.update([], [['one','done',8,'Read back','Original']], 't1','First')
        tasks.update(rows, [['one','partial',9,'Needs another pass','Latest']], 't2','Second')
        tasks.update(rows, [['one','partial',9,'Needs another pass','Latest']], 't2','Second')
        self.assertEqual(len(rows), 2)
        view = tasks.markdown(tasks.history(rows))
        self.assertNotIn('👍', view)
        for word in ('Original','Latest','First','Read back','Needs another pass'):
            self.assertIn(word, view)
        tasks.update(rows, [['one','done',10,'Verified again']], 't2','Second')
        self.assertIn('I, Second,', tasks.markdown(tasks.history(rows)))

    def test_invalid_rows(self):
        for state, score, note, model in [('done',10,'OK',None),('done',0,'OK','Model'),
                                         ('done',5,'','Model'),('working',11,'X','Model'),
                                         ('working',True,'X','Model'),('invalid',5,'X',None)]:
            with self.assertRaises(ValueError):
                tasks.update([], [['one',state,score,note,'title']], 'turn',model)

    def test_answer_line_is_separate_from_task_attribution(self):
        groups = tasks.history(tasks.update([], [['one','done',9,'Checked','Export']], 't1','Worker'))
        rows = [group[-1] for group in groups]
        url = 'http://127.0.0.1:1234/index.html?doc=example'
        link = f'[Tasks · 1 of 1 done]({url})'
        self.assertEqual(tasks.reply_link(rows, url), link)
        line = 'Model: Other · high effort · Fast speed'
        self.assertEqual(tasks.reply_link(rows, url, line), f'{line} · {link}')
        self.assertIn('I, Worker,', tasks.markdown(groups))
        for invalid in ('', 'Model: ', 'Model: Example\nsecond line'):
            with self.assertRaises(ValueError):
                tasks.reply_link(rows, url, invalid)

    def test_inert_display(self):
        rows = tasks.update([], [['one','open',0,'[x](file:///secret)','</details><script>bad()</script>']],None,None)
        self.assertNotIn('<script>bad', tasks.markdown(tasks.history(rows)))
        self.assertNotIn('[x](', tasks.markdown(tasks.history(rows)))

    def test_missing_current_identity_never_uses_last_turn(self):
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            log = home / 'sessions/2026/01/01/rollout-a-test.jsonl'
            log.parent.mkdir(parents=True)
            log.write_text(json.dumps(dict(type='turn_context',payload=dict(turn_id='t1',model='gpt-1-test'))) + '\n')
            self.assertEqual(tasks.current_turn(home,'test'),('t1','GPT-1 Test'))
            with log.open('a') as f:
                print(json.dumps(dict(type='event_msg',payload=dict(type='task_started',turn_id='t2'))),file=f)
            self.assertEqual(tasks.current_turn(home,'test'),(None,None))
