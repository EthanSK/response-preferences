#!/usr/bin/env python3
"""Check mechanically verifiable reply formatting, never semantic correctness."""
import argparse
from pathlib import Path
import re
import importlib.util

_spec = importlib.util.spec_from_file_location('reply_math', Path(__file__).with_name('math-validation.py'))
math_validation = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(math_validation)

_rainbow_spec = importlib.util.spec_from_file_location('reply_rainbow', Path(__file__).with_name('rainbow-quote.py'))
rainbow_quotes = importlib.util.module_from_spec(_rainbow_spec)
_rainbow_spec.loader.exec_module(rainbow_quotes)

MARKERS = {'🧪', '🛠️', '⮑', '✅', '❌', '👀', '🐌', '🐞', 'ⓘ', '🫵', '🤨', '⚠️', '❓', '💡', '⚖️', '⛔❗', '🧠', '➕➕❗', '🖥️', '👉'}
# The one approved pairing of two existing markers, not a new meaning: it marks
# only a Manual checks for you heading. User correction — 2026-10-11.
MANUAL_CHECKS_FOR_YOU_MARKER = '🖥️🫵'
MARKER = re.compile(r'\\\((?:\\([a-zA-Z]+))?\\text\{([^{}]+)\}\\\)')
# Match plain leading markers too, so commentary still checks vocabulary and placement.
# The empty first group keeps the same (size, symbol) shape as wrapped markers.
# The paired marker comes first so its finger is still seen in commentary.
PLAIN_MARKER = re.compile(r'()(⛔❗|➕➕❗|➕➕|🖥️?🫵|[\U0001F300-\U0001FAFF⮑ⓘ✅❌⚠⛔➕⚖❓][\ufe0f]?)')
# Nested underlines do not exempt a highlight from palette/font/link checks.
COLOUR = re.compile(r'\\\(\\color\{([^{}]+)\}\{\\(textsf|textrm)\{.*?\}\}\\\)')
COLOUR_SWITCH = re.compile(r'\\\(\\(textsf|textrm)\{\\color\{([^{}]+)\}(?:[^{}]|\{[^{}]*\})*\}\\\)')
COLOUR_TEXT = re.compile(r'\\\(\\color\{([^{}]+)\}\\text\{[^{}]*\}\\\)')
COLOUR_COMMAND = re.compile(r'\\color\{([^{}]+)\}')
LINK = re.compile(r'\[([^\]\n]*)\]\((<[^>\n]+>|[^)\n]+)\)')
ANNOTATION = re.compile(r':codex-annotation\{index="([0-9]+)"\}')
ANNOTATION_CONTEXT_LABELS = ('In response to',)
INLINE_CODE = re.compile(r'(?<!`)`[^`\n]+`(?!`)')
PALETTE = {'#ef4444', '#22c55e', '#fb923c', '#67e8f9'}
TOPIC_COLOUR = '#b8a4d9'
CARET = r'\(\raisebox{0.3em}{\Large\text{⌄}}\)'
WORKING_CARET = '⌄'
# Each expression is selectable but unbreakable. Short chunks give the browser
# real spaces between expressions where it can wrap.
MAX_PROSE_CHARACTERS = 64
INLINE_MATH = re.compile(r'\\\((.*?)\\\)')
# Manual checks lists checks the agent ran; Manual checks for you lists checks
# for the user. User correction — 2026-10-11. LaTeX wrappers are stripped first,
# so plain, bold, Markdown and underlined LaTeX headings all count.
HEADING_SYNTAX = re.compile(r'\\(?:huge|Large|LARGE|underline|textsf|textbf|text)\b|\\[()]|[{}]')
# Only marker symbols and spaces may precede the heading, so a list item or
# sentence that merely mentions Manual checks is not treated as a heading.
# A single character class keeps the match linear.
MANUAL_CHECKS_HEADING = re.compile(r'([\s\u2190-\u2bff\U0001F300-\U0001FAFF\ufe0f]*)(?:#{1,6}\s+)?(?:\*\*)?Manual checks( for you)?\b', re.IGNORECASE)
# Structural bounds only: real question/answer coverage is checked by the author.
QUESTION_COVERAGE = re.compile(r'Coverage since last final reply: (\d+) user messages?; (\d+)/(\d+) requests and steers addressed\.\Z')
# An even run of backslashes does not escape TeX's comment character.
UNESCAPED_PERCENT = re.compile(r'(?<!\\)(?:\\\\)*%')


def colour_spans(line):
    """Return supported highlights, including short sans-serif colour switches."""
    spans = [(m, m.group(1), m.group(2)) for m in COLOUR.finditer(line)]
    spans.extend((m, m.group(2), m.group(1)) for m in COLOUR_SWITCH.finditer(line))
    spans.extend((m, m.group(1), 'text') for m in COLOUR_TEXT.finditer(line))
    return sorted(spans, key=lambda item: item[0].start())


def coloured_visible_text(match):
    """Extract visible words from one supported colour expression."""
    expression = match.group(0)
    expression = re.sub(r'\\(?:textsf|textrm|text)\{|\\color\{[^}]*\}', '', expression)
    expression = expression.replace(r'\(', '').replace(r'\)', '')
    return expression.replace('{', '').replace('}', '').strip()


def has_text_underscore(expression):
    """Catch literal underscores in text wrappers, preserving math subscripts."""
    modes = [False]
    pending = None
    for token in re.findall(r'\\[A-Za-z]+|\\.|[^\\]', expression):
        if token.startswith('\\'):
            if token in {r'\textsf', r'\textrm', r'\text'}:
                pending = True
            elif token == r'\ensuremath':
                pending = False
            continue
        if token == '{':
            modes.append(modes[-1] if pending is None else pending)
            pending = None
        elif token == '}' and len(modes) > 1:
            modes.pop()
        elif token == '$':
            modes[-1] = not modes[-1]
        elif token == '_' and modes[-1]:
            return True
        elif not token.isspace():
            pending = None
    return False


def prose_length(expression):
    """Approximate visible text in the supported inline prose syntax, not TeX math."""
    if not re.search(r'\\(?:textsf|textrm|text)\{', expression):
        return 0
    # Remove command arguments that are not visible text before stripping wrappers.
    visible = re.sub(r'\\(?:color|textcolor|raisebox)\{[^{}]*\}', '', expression)
    visible = re.sub(r'\\[A-Za-z]+\s*', '', visible)
    visible = re.sub(r'\\([^A-Za-z])', r'\1', visible)
    return len(re.sub(r'\s+', ' ', visible.replace('{', '').replace('}', '')).strip())


def group_end(expression, opening):
    """Return the matching closing brace, respecting TeX commands and escapes."""
    depth = 1
    index = opening + 1
    while index < len(expression):
        if expression[index] == '\\':
            command = re.match(r'\\[A-Za-z]+', expression[index:])
            index += len(command.group(0)) if command else 2
            continue
        if expression[index] == '{':
            depth += 1
        elif expression[index] == '}':
            depth -= 1
            if depth == 0:
                return index
        index += 1
    return len(expression)


def has_unwrapped_underline(expression):
    """Reject prose underlines that KaTeX would render as space-free maths."""

    text_ranges = []
    for match in re.finditer(r'\\(?:textsf|textrm|text)\{', expression):
        opening = match.end() - 1
        text_ranges.append((opening, group_end(expression, opening)))
    for match in re.finditer(r'\\underline\{', expression):
        argument = match.end()
        if re.match(r'\\(?:textsf|textrm|text)\{', expression[argument:]):
            continue
        if any(start < match.start() < end for start, end in text_ranges):
            continue
        return True
    return False


def formatted_text_word_counts(expression):
    """Return word counts for outer text wrappers: each is one browser box."""
    counts = []
    consumed_until = -1
    for match in re.finditer(r'\\(?:textsf|textrm|text)\{', expression):
        if match.start() < consumed_until:
            continue
        opening = match.end() - 1
        closing = group_end(expression, opening)
        consumed_until = closing
        argument = expression[opening + 1:closing]
        visible = re.sub(r'\\[A-Za-z]+\s*', '', argument)
        visible = re.sub(r'\\([^A-Za-z])', r'\1', visible)
        visible = visible.replace('{', '').replace('}', '')
        counts.append(len(re.findall(r'\S+', visible)))
    return counts


def leading_marker(line):
    return MARKER.match(line) or PLAIN_MARKER.match(line)


def direct_reply_errors(text, require_answer=True):
    """Check the desktop draft even if the whole response block was omitted."""
    # A handoff can be phrased as a command. A success tick alone used to
    # pass because there was no arrow to trigger the quote check. — GPT-6.3 Astra
    errors = []
    found = False
    fence = None
    lines = text.splitlines()
    for index, raw in enumerate(lines):
        line = raw.lstrip()
        boundary = re.match(r'(`{3,}|~{3,})', line)
        if boundary:
            token = boundary[1]
            if not fence:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence):
                fence = None
            continue
        marker = leading_marker(line)
        if fence or not marker or marker[2] != '⮑':
            continue
        found = True
        end = index
        while end and not lines[end-1].strip():
            end -= 1
        start = end
        while start and lines[start-1].lstrip().startswith('>'):
            start -= 1
        quote = [part.lstrip()[1:].strip() for part in lines[start:end]]
        if len(quote) < 3 or not re.fullmatch(r'\*\*In response to:\*\*\s+\S.*', quote[0]) or quote[1]:
            errors.append(f'Line {index+1}: Put the In response to sentence, bare > and rainbow request in one continuous quote.')
            continue
        # Count the helper's actual coloured math, never an inline code sample.
        request = ' '.join(quote[2:])
        math = INLINE_MATH.findall(INLINE_CODE.sub('', request))
        if not any(rainbow_quotes.is_rainbow_colour(colour)
                   for expression in math for colour in COLOUR_COMMAND.findall(expression)):
            errors.append(f'Line {index+1}: Include the visible rainbow reminder of the original request.')
    if require_answer and not found:
        errors.append('Missing direct answer. Include the original request in a rainbow quote with In response to and an enlarged ⮑, even for a brief completion after a handoff.')
    return errors


def annotation_errors(text, require_context=False):
    """Check the full context layout only when the caller explicitly requests it."""
    if not require_context:
        return []
    errors = []
    counts = dict.fromkeys(ANNOTATION_CONTEXT_LABELS, 0)
    seen = set()
    fence = None
    pending_label = None
    checked_first_answer = False
    for number, raw in enumerate(text.splitlines(), 1):
        line = raw.lstrip()
        opening = re.match(r'(`{3,}|~{3,})', line)
        if opening:
            pending_label = None
            token = opening.group(1)
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence):
                fence = None
            continue
        if fence is not None:
            continue
        if line.startswith('>'):
            context = line[1:].strip().replace('**', '')
            label = next((label for label in ANNOTATION_CONTEXT_LABELS if context.startswith(label + ':')), None)
            if label is not None:
                pending_label = label
                context = context[len(label) + 1:].strip()
            if pending_label is not None and context:
                counts[pending_label] += 1
                pending_label = None
            continue
        pending_label = None
        line = INLINE_CODE.sub('', line)
        if require_context and not checked_first_answer and '⮑' in line:
            checked_first_answer = True
            for label in ANNOTATION_CONTEXT_LABELS:
                if not counts[label]:
                    errors.append(f'Line {number}: The Agent Flow answer needs quoted {label}: context before its answer. The short rainbow question does not replace it.')
        for annotation in ANNOTATION.finditer(line):
            index = annotation.group(1)
            if index in seen:
                continue
            seen.add(index)
            for label in ANNOTATION_CONTEXT_LABELS:
                if counts[label] < len(seen):
                    errors.append(f'Line {number}: Annotation {index} needs its own quoted {label}: context before the answer/reference. The short rainbow question and native popup do not replace it.')
    if require_context and not checked_first_answer:
        errors.append('The annotated reply needs a direct-answer arrow after its descriptive In response to context sentence.')
    return errors


def check(text, check_paths=True, approved_project_markers=(), require_pointer=True, commentary=False, hover_contexts=(), require_annotation_context=False, require_question_coverage=False):
    errors = math_validation.check_math(text)
    if not commentary:
        errors.extend(annotation_errors(text, require_annotation_context))
    topic_lines = []
    coverage_lines = []
    last_line = max((i for i, line in enumerate(text.splitlines(), 1) if line.strip()), default=0)
    previous = ''
    has_pointer = False
    fence = None
    source_context_available = False
    pending_source_context = False
    question_has_source_context = None
    caret = WORKING_CARET if commentary else CARET
    for number, raw in enumerate(text.splitlines(), 1):
        stripped = raw.lstrip()
        opening = re.match(r'(`{3,}|~{3,})', stripped)
        if opening:
            token = opening.group(1)
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence):
                fence = None
            continue
        if fence is not None:
            continue
        # Context and quoted evidence are separate from the answer being checked.
        if stripped.startswith('>'):
            context = stripped[1:].strip().replace('**', '')
            is_rainbow_question = any(rainbow_quotes.is_rainbow_colour(match.group(1)) for match in COLOUR_COMMAND.finditer(context))
            if context.startswith('In response to:'):
                source_context_available = bool(context.removeprefix('In response to:').strip())
                pending_source_context = not source_context_available
            elif any(context.startswith(label + ':') for label in ANNOTATION_CONTEXT_LABELS):
                pending_source_context = False
            elif pending_source_context and context and not is_rainbow_question:
                source_context_available = True
                pending_source_context = False
            if is_rainbow_question:
                if question_has_source_context is None:
                    question_has_source_context = source_context_available
                    source_context_available = False
            previous = raw
            continue
        line = re.sub(r'(`+).*?\1', '', raw)
        def fail(message):
            errors.append(f'Line {number}: {message}')
        if stripped:
            if '⮑' in line and question_has_source_context is False:
                fail('Put a nonempty descriptive In response to context sentence before every rainbow question, without shortening the rainbow text.')
            source_context_available = False
            pending_source_context = False
            question_has_source_context = None
        if raw.strip().startswith('Coverage since last final reply:'):
            coverage_lines.append(number)
            if commentary:
                fail('Questions coverage counts belong only in the final reply, never commentary.')
            coverage = QUESTION_COVERAGE.fullmatch(raw.strip())
            if not coverage:
                fail('Use the coverage line with user messages since the last final reply and addressed/total requests or steers.')
            else:
                messages, answered, detected = map(int, coverage.groups())
                if answered > detected or (detected and not messages):
                    fail('Coverage counts are inconsistent: addressed items cannot exceed requests; requests need a user message in the window.')
            if number != last_line:
                fail('Put question coverage at the end of the reply body.')
        for expression in INLINE_MATH.finditer(line):
            if UNESCAPED_PERCENT.search(expression.group(1)):
                fail(r'Bare % inside LaTeX starts a TeX comment and breaks the expression, even in phrases like 100% sure. Reword the cue or move the percentage into ordinary Markdown; escape it as \% only when it must be styled.')
            if has_text_underscore(expression.group(1)):
                fail(r'Escape literal underscores in LaTeX text as \_, or keep identifiers in ordinary inline code and underline surrounding prose. Bare _ in text can expose red raw syntax.')
            if has_unwrapped_underline(expression.group(1)):
                fail(r'Keep spaces inside an underline with \(\underline{\textsf{short clue}}\). Bare \underline{words with spaces} renders as space-free maths.')
            if prose_length(expression.group(1)) > MAX_PROSE_CHARACTERS:
                fail('A LaTeX expression exceeds 64 approximate visible characters and may overflow. Shorten the styled cue and leave supporting prose in ordinary Markdown.')
        # Ordinary Markdown prose is the preferred companion to short styled
        # cues. Keep checking the expressions themselves, not the surrounding
        # sentence for LaTeX coverage.
        heading = MANUAL_CHECKS_HEADING.match(HEADING_SYNTAX.sub('', line))
        if heading:
            markers, for_you = heading.group(1), heading.group(2)
            if for_you and not ('🖥' in markers and '🫵' in markers):
                fail('Start every Manual checks for you section with the computer and pointing-at-you markers together: 🖥️🫵.')
            elif not for_you and '🖥' not in markers:
                fail('Start every Manual checks section with the 🖥️ computer marker.')
            elif not for_you and '🫵' in markers:
                fail('Manual checks lists only checks the agent ran; put checks for the user under a 🖥️🫵 Manual checks for you heading.')
        if '<!--' in line:
            fail('Keep hidden comments and notification metadata out of the reply.')
        if re.search(r'</?u(?:\s[^>]*)?>', line, re.IGNORECASE):
            fail(r'Never use HTML <u> tags in a reply; Codex can display them literally. Use \(\underline{\textsf{short clue}}\) instead.')
        if '⮑' in INLINE_MATH.sub('', line):
            fail('Give each direct answer its own visible question and enlarged arrow, not a small inline arrow.')
        matches = list(MARKER.finditer(line))
        plain = PLAIN_MARKER.match(line, len(line) - len(line.lstrip()))
        if plain:
            matches.insert(0, plain)
        for match in matches:
            # The paired Manual checks for you marker also points at the user.
            if '🫵' in match.group(2) or match.group(2) == '👉':
                has_pointer = True
                if commentary:
                    fail('Reserve attention fingers for the final reply, not working commentary.')
            if match.group(2) == '👉' and line[match.end():].strip() in {'', CARET, WORKING_CARET}:
                fail('Put the reading pointer inline immediately before its takeaway.')
            # A direct answer is aimed at the user, so its ⮑ stays enlarged
            # even in working commentary; every other working marker is plain.
            # User request — 2026-10-04.
            if commentary and match.group(2) == '⮑':
                if match.group(1) != 'huge':
                    fail('Keep a ⮑ direct answer large in working commentary too, with lowercase \\huge.')
            elif commentary and match.re is MARKER:
                fail('Use plain normal-size markers in working commentary, without LaTeX size wrappers.')
            elif not commentary and match.group(1) != 'huge':
                fail('Use lowercase \\huge for section markers.')
            if match.group(2) not in MARKERS | {MANUAL_CHECKS_FOR_YOU_MARKER} | set(approved_project_markers):
                fail('Use an approved marker without substitutions or combinations.')
            if match.group(2) != '👉' and (line[:match.start()].strip() or raw.startswith((' ', '\t'))):
                fail('Place the marker first and left-aligned, before its text.')
            tail = line[match.end():].strip()
            if not tail:
                fail('Add the approved ⌄ after a standalone section marker, using this reply phase’s size.')
            elif tail in {'▾', '∨', WORKING_CARET, CARET, r'\(\LARGE\text{⌄}\)', r'\(\Large\text{⌄}\)'} and tail != caret:
                fail('Use the approved ⌄ size for this reply phase.')
            elif (tail.startswith(('▾', '∨', '⌄')) or tail.startswith(CARET)) and tail != caret:
                fail('The chevron belongs only beside a standalone section marker, not inline text.')
            if match.group(2) == '⮑' and tail in {'', '▾', '∨', CARET, WORKING_CARET}:
                fail('Keep the return arrow beside the opening answer, even when a table or list follows.')
            if match.group(2) == '⮑' and not previous.lstrip().startswith('>'):
                fail('Put the relevant question/excerpt in a blockquote just above the answer.')
        spans = colour_spans(line)
        for match, colour, font in spans:
            if colour == 'magenta':
                if font != 'textrm':
                    fail('Skill names use upright serif \\textrm in magenta.')
                if not re.match(r'\s*\[↗\]\(', line[match.end():]):
                    fail('Follow each magenta skill name with its own clickable ↗.')
            elif colour == TOPIC_COLOUR:
                # The closing reminder is one selectable lavender expression.
                parts = colour_spans(line)
                prefix_old = r'\(\color{#b8a4d9}{\textsf{About: '
                prefix_new = r'\(\textsf{\color{#b8a4d9}About: '
                prefix_simple = r'\(\color{#b8a4d9}\text{About: '
                remainder = line
                for p, _, _ in reversed(parts):
                    remainder = remainder[:p.start()] + remainder[p.end():]
                visible_parts = [coloured_visible_text(p) for p, _, _ in parts]
                valid = (line.strip().startswith((prefix_old, prefix_new, prefix_simple))
                         and line.count('About: ') == 1
                         and not remainder.strip()
                         and all(c == TOPIC_COLOUR and f in {'textsf', 'text'} for _, c, f in parts)
                         and all(visible_parts)
                         and visible_parts[0].removeprefix('About:').strip())
                if not valid:
                    fail('Use muted lavender only for one closing About: reminder, split into short normal-size text chunks when needed.')
                if number not in topic_lines:
                    topic_lines.append(number)
                following = [s.strip() for s in text.splitlines()[number:] if s.strip()]
                if following and not (len(following) == 1 and following[0].startswith('Coverage since last final reply:')):
                    fail('Put the topic reminder at the end, followed only by its question-coverage line.')
            elif colour not in PALETTE or font not in {'textsf', 'text'}:
                fail('Use an approved highlight colour with normal-size text.')
        for expression in INLINE_MATH.finditer(line):
            for colour in COLOUR_COMMAND.findall(expression.group(1)):
                if colour not in PALETTE | {TOPIC_COLOUR, 'magenta'}:
                    fail('Use an approved highlight colour inside the short paragraph chunk.')
        if re.search(r'(?:\*\*)?Skill use:', line):
            current_marker = leading_marker(line)
            prior = previous.strip().removesuffix(' ' + caret)
            prior_marker = leading_marker(prior)
            if prior_marker and prior_marker.end() != len(prior):
                prior_marker = None
            if not any(m and m.group(2) == '🧠' for m in [current_marker, prior_marker]):
                fail('Start skill announcements with 🧠.')
            if not any(c == 'magenta' and f == 'textrm' for _, c, f in colour_spans(line)):
                fail('Skill announcements need magenta upright-serif skill names and adjacent ↗ links.')
        for match in LINK.finditer(line):
            label, target = match.groups()
            target = target.strip('<>')
            if '\\color' in label:
                fail('Keep coloured LaTeX outside the link label; link an adjacent ↗.')
            if label.lower() in {'open', 'open skill'}:
                fail('Use ↗, not an opening-word label.')
            path = re.sub(r':\d+$', '', target)
            if path.startswith('/'):
                paired_workspace_source = label == 'Workspace file' and re.search(r'\]\(http://(?:127\.0\.0\.1|localhost):\d+/index\.html\?doc=[^\s)]+\)', line[:match.start()])  # The required workspace source accompanies its preceding reader; it does not replace that reader.
                if path.lower().endswith('.md') and not paired_workspace_source:
                    fail('Generate an HTML viewer for a Markdown reference.')
                if check_paths and not (label == '↗' and target in hover_contexts) and not Path(path).exists():
                    fail('The local link destination does not exist: ' + path)
        if line.strip():
            previous = line
    if commentary and topic_lines:
        errors.append('About reminders belong only in the final reply, never commentary.')
    if len(coverage_lines) > 1 or (require_question_coverage and not commentary and len(coverage_lines) != 1):
        errors.append('Include exactly one question-coverage line at the end of the reply body.')
    if require_pointer and not has_pointer:
        errors.append('Include 🫵 for a real user action, or 👉 before the main reading takeaway.')
    return errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reply', type=Path)
    parser.add_argument('--commentary', action='store_true', help='Check a work update: plain normal-size markers except an enlarged ⮑ answer, no attention fingers, and no About or Questions coverage footers.')
    parser.add_argument('--notice-only', action='store_true', help='Unsolicited notice with no user request to answer. A handoff result is a direct answer.')

    parser.add_argument('--skip-path-check', action='store_true', help='For portable fixtures only; real replies must verify destinations.')
    parser.add_argument('--approved-project-marker', action='append', default=[], help='Exact symbol already approved by the user for this project; repeat for each mapping.')
    parser.add_argument('--hover-context', action='append', default=[], help='Exact user-approved hover-only destination; real file links remain checked.')
    parser.add_argument('--require-annotation-context', action='store_true', help='Require the In response to context sentence, including when no rainbow markup is present.')
    parser.add_argument('--require-question-coverage', action='store_true', help='Require final-reply question counts at the end of the reply body; validates structure and numeric bounds, not semantic coverage.')
    parser.add_argument('--claude-render', action='store_true', help='Claude desktop pre-send check: only KaTeX syntax and the Claude guard that shows rejected expressions as raw text, including blockquoted reminders. Skips structural rules.')
    args = parser.parse_args()
    text = args.reply.read_text(encoding='utf-8')
    if args.claude_render:
        errors = math_validation.check_math(text) + math_validation.claude_raw_errors(text)
        print('\n'.join(errors) if errors else 'Claude render check passed. Meaning and visual appearance still need review.')
        raise SystemExit(bool(errors))
    errors = check(text, not args.skip_path_check, args.approved_project_marker, require_pointer=not args.commentary, commentary=args.commentary, hover_contexts=args.hover_context, require_annotation_context=args.require_annotation_context, require_question_coverage=args.require_question_coverage)
    errors.extend(direct_reply_errors(text, require_answer=not (args.commentary or args.notice_only)))

    print('\n'.join(errors) if errors else 'Reply structure passed. Meaning, coverage and visual appearance still need review.')
    raise SystemExit(bool(errors))
