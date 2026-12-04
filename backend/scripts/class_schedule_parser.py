import re
import json
import pdfplumber

# Regular expressions for parsing course header, including dc_flag
# Format: DEPT NUM DC_FLAG TITLE Credit(s): CREDIT [SBC: SBC]
COURSE_HDR_RE = re.compile(r'''
    ^\s*
    (?P<dept>[A-Z&]{2,6})\s+                           # department code
    (?P<num>\d{3})\s+                                  # course number
    (?P<dc_flag>[A-Z0-9&+\-*()\/,\.]+?)\s+             # DC flag - uppercase, numbers, &, and common symbols
    (?P<title>.*?)\s+                                  # course title (non-greedy)
    Credit\(s\):\s*
    (?P<credit>\d+(?:\.\d+)?(?:\s+to\s+\d+(?:\.\d+)?)?)  # credit hours
    (?:\s+SBC:\s*(?P<sbc>.+?))?                        # optional SBC designation
    \s*$
''', re.VERBOSE)

# Regular expressions for parsing course header, without dc_flag
# Format: DEPT NUM TITLE Credit(s): CREDIT [SBC: SBC]
COURSE_HDR_RE_NO_FLAG = re.compile(r'''
    ^\s*
    (?P<dept>[A-Z&]{2,6})\s+                           # department code
    (?P<num>\d{3})\s+                                  # course number
    (?P<title>.*?)\s+                                  # course title (non-greedy)
    Credit\(s\):\s*
    (?P<credit>\d+(?:\.\d+)?(?:\s+to\s+\d+(?:\.\d+)?)?)  # credit hours (e.g. 3 or 1.5 to 4.5)
    (?:\s+SBC:\s*(?P<sbc>.+?))?                        # optional SBC designation
    \s*$
''', re.VERBOSE)

# Regular expressions for parsing course sections
# Format: CLS_NUM COMPONENT SECTION DAYS_TIME START END BUILDING ROOM INSTRUCTOR
SECTION_RE = re.compile(r'''
    ^.*?
    (?P<class_no>\d{5})\s+                            # 5-digit class number
    (?P<component>[A-Z]+)\s+                          # component like LEC/LAB/TUT
    (?P<section>[A-Z]?\d{1,3}[A-Z]?)\s+                # section id, e.g. 01, S01, T02
    (?P<days_time>
        (?:
            [MTWRFSU]{1,4}\s+\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:AM|PM)  # e.g. TR 12:30-01:50PM
            |RECR{1,4}\s+\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:AM|PM)  # e.g. RECR 12:30-01:50PM
            |RECT{1,4}\s+\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:AM|PM)  # e.g. RECT 12:30-01:50PM
            |TRF{1,4}\s+\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:AM|PM)  # e.g. TRF 12:30-01:50PM
            |APPT\s+TBA                                  # appointment TBA
            |HTBA\s+TBA
        )
    )\s+
    (?P<start>\d{2}-[A-Z]{3}-\d{4})\s+                # start date
    (?P<end>\d{2}-[A-Z]{3}-\d{4})\s+                  # end date
    (?P<building>(?:TBA|TBD|ONLINE|ARR|.+?))\s+        # building (non-greedy)
    (?P<room>(?:\S*\d\S*|TBA|TBD|ONLINE|ARR))\s+       # room — must contain at least one digit
    (?P<instructor>.+)$                               # instructor — rest of line
''', re.VERBOSE)

# Some sections do not have class numbers because they are associated with a lab
# Regular expression for parsing course sections without class number
# Format: COMPONENT SECTION DAYS_TIME START END BUILDING ROOM INSTRUCTOR
SECTION_RE_NO_CLS_NUM = re.compile(r'''
    ^\s*
    (?P<component>[A-Z]+)\s+                          # component like LEC/LAB/TUT
    (?P<section>[A-Z]?\d{1,3}[A-Z]?)\s+                # section id, e.g. 01, S01, T02
    (?P<days_time>
        (?:
            [MTWRFSU]{1,4}\s+\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:AM|PM)  # e.g. TR 12:30-01:50PM
            |APPT\s+TBA                                  # appointment TBA
            |HTBA\s+TBA
        )
    )\s+
    (?P<start>\d{2}-[A-Z]{3}-\d{4})\s+                # start date
    (?P<end>\d{2}-[A-Z]{3}-\d{4})\s+                  # end date
    (?P<building>(?:TBA|TBD|ONLINE|ARR|.+?))\s+        # building (non-greedy)
    (?P<room>(?:\S*\d\S*|TBA|TBD|ONLINE|ARR))\s+       # room — must contain at least one digit
    (?P<instructor>.+)$                               # instructor — rest of line
''', re.VERBOSE)

# Some lines continue sections without repeating class number, component, or section,
# usually the lecture has multiple meeting times, locations, or instructors.
# Format: DAYS_TIME START END BUILDING ROOM INSTRUCTOR
SECTION_RE_CONTINUE = re.compile(r'''
    ^\s*
    (?P<days_time>
        (?:
            [MTWRFSU]{1,4}\s+\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:AM|PM)  # e.g. TR 12:30-01:50PM
            |APPT\s+TBA                                  # appointment TBA
            |HTBA\s+TBA
        )
    )\s+
    (?P<start>\d{2}-[A-Z]{3}-\d{4})\s+                # start date
    (?P<end>\d{2}-[A-Z]{3}-\d{4})\s+                  # end date
    (?P<building>(?:TBA|TBD|ONLINE|ARR|.+?))\s+        # building (non-greedy)
    (?P<room>(?:\S*\d\S*|TBA|TBD|ONLINE|ARR))\s+       # room — must contain at least one digit
    (?P<instructor>.+)$                               # instructor — rest of line
''', re.VERBOSE)

HEAD_LINE_RE = re.compile(r'^(Undergraduate|DEPT|Cls)')


def file_valid(path):
    """ Check if the file at the given path is a valid PDF. """
    try:
        with pdfplumber.open(path) as pdf:
            return len(pdf.pages) > 0
    except Exception:
        return False


def normalize_lines(text):
    """ Normalize text by removing extra spaces, non-breaking spaces, and empty lines. """
    text = text.replace('\xa0', ' ')
    lines = [ln.rstrip() for ln in text.splitlines() if ln.strip()]

    cleaned = []
    for ln in lines:
        # Skip long underline/equals separators
        if re.match(r'^[_\-=\s]{5,}$', ln):
            continue
        # Skip header lines
        if HEAD_LINE_RE.match(ln):
            continue
        cleaned.append(ln)

    return cleaned


def parse_pdf(path):
    """ Parse the PDF at the given path and return structured course data. """
    courses = []
    with pdfplumber.open(path) as pdf:
        all_text = '\n'.join(p.extract_text() or '' for p in pdf.pages)
    lines = normalize_lines(all_text)

    # The second line should contain the term info
    if len(lines) < 2 or not lines[1].startswith('Schedule of Classes for'):
        raise ValueError('PDF format is not as expected.')

    term = ' '.join(lines[1].replace('Schedule of Classes for', '').strip().split(' ')[0:2])

    current = None
    # buffer_desc = []
    for ln in lines:
        ln_stripped = ln.strip()
        if not ln_stripped:
            continue

        m = COURSE_HDR_RE.match(ln_stripped)
        if m:
            if current:
                # current['description'] = ' '.join(buffer_desc).strip()
                courses.append(current)
            d = m.groupdict()
            current = {
                "dept": d['dept'],
                "number": d['num'],
                # "dc_flag": d['dc_flag'] or "",
                # "title": d['title'],
                # "credits": d['credit'],
                # "sbc": d['sbc'] or "",
                # "description": "",
                "sections": []
            }
            # buffer_desc = []
            continue

        m = COURSE_HDR_RE_NO_FLAG.match(ln_stripped)
        if m:
            if current:
                # current['description'] = ' '.join(buffer_desc).strip()
                courses.append(current)
            d = m.groupdict()
            current = {
                "dept": d['dept'],
                "number": d['num'],
                # "dc_flag": "",
                # "title": d['title'],
                # "credits": d['credit'],
                # "sbc": d['sbc'] or "",
                # "description": "",
                "sections": []
            }
            # buffer_desc = []
            continue

        m = SECTION_RE.match(ln_stripped)
        if m and current:
            d = m.groupdict()
            section = {
                "class_number": d['class_no'],
                "component": d['component'],
                "section": d['section'],
                "days_time": d['days_time'].strip(),
                "start_date": d['start'],
                "end_date": d['end'],
                "building": ' '.join(d['building'].split()),
                "room": d['room'],
                "instructor": ' '.join(d['instructor'].split())
            }
            current['sections'].append(section)
            continue

        m = SECTION_RE_NO_CLS_NUM.match(ln_stripped)
        if m and current:
            d = m.groupdict()
            section = {
                "class_number": "",
                "component": d['component'],
                "section": d['section'],
                "days_time": d['days_time'].strip(),
                "start_date": d['start'],
                "end_date": d['end'],
                "building": ' '.join(d['building'].split()),
                "room": d['room'],
                "instructor": ' '.join(d['instructor'].split())
            }
            current['sections'].append(section)
            continue

        m = SECTION_RE_CONTINUE.match(ln_stripped)
        if m and current and current['sections']:
            d = m.groupdict()
            last_section = current['sections'][-1]
            section = {
                "class_number": last_section.get("class_number", ""),
                "component": last_section.get("component", ""),
                "section": last_section.get("section", ""),
                "days_time": d['days_time'].strip(),
                "start_date": d['start'],
                "end_date": d['end'],
                "building": ' '.join(d['building'].split()),
                "room": d['room'],
                "instructor": ' '.join(d['instructor'].split())
            }
            if (section['days_time'] == last_section.get("days_time", "") and
                    section['start_date'] == last_section.get("start_date", "") and
                    section['end_date'] == last_section.get("end_date", "") and
                    section['building'] == last_section.get("building", "") and
                    section['room'] == last_section.get("room", "")):
                last_section['instructor'] = last_section['instructor'] + ';' + section['instructor']
            else:
                current['sections'].append(section)
            continue

        # if ln_stripped.startswith("Note") and current:
        #     if current['sections']:
        #         note = ln_stripped.replace("Note:", "").strip()
        #         current['sections'][-1]['note'] = note
        #     continue

        # if current and not ln_stripped.startswith(("Undergraduate", "DEPT", "Cls")):
        #     buffer_desc.append(ln_stripped)

    if current:
        # current['description'] = ' '.join(buffer_desc).strip()
        courses.append(current)

    return [term, courses]


if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Invalid argument", file=sys.stderr)
        sys.exit(1)
    if not file_valid(sys.argv[1]):
        print("Invalid PDF file", file=sys.stderr)
        sys.exit(1)
    try:
        input_path = sys.argv[1] if len(sys.argv) > 1 else "courses.pdf"
        parsed = parse_pdf(input_path)
        print(json.dumps(parsed, indent=2, ensure_ascii=True), flush=True, file=sys.stdout)
    except Exception as e:
        print(f"Error processing PDF: {e}", file=sys.stderr)
        sys.exit(1)

