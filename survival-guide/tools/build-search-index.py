#!/usr/bin/env python3
"""Build survival-guide/assets/search-index.js from the six unit pages.

Run after editing any unit page:
    python3 -I survival-guide/tools/build-search-index.py      (from the mrd-notes folder)

Standard library only. Every <h2>/<h3> in a unit page's <main> becomes one search entry.
Heading ids are made by guide.js at page load with the SAME slug rule as slug() below
(h3 without an id -> "t-" + slug, numbered -2, -3 … for repeats), so a result links
straight to its heading. Keep the two slug functions in step.
"""
import html.parser
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # survival-guide/
UNITS = [
    ('unit-1-matter', 1, 'Matter'),
    ('unit-2-the-mole', 2, 'The Mole'),
    ('unit-3-reactions', 3, 'Chemical Reactions 1'),
    ('unit-4-the-atom', 4, 'The Atom'),
    ('unit-5-periodic-table-naming', 5, 'Periodic Table & Naming'),
    ('unit-6-predicting-products', 6, 'Predicting Products'),
]
SUBS = str.maketrans('₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻', '01234567890123456789+-')
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
BLOCK = {'p', 'div', 'li', 'ol', 'ul', 'h1', 'h2', 'h3', 'h4', 'summary', 'td', 'th', 'tr', 'dt', 'dd', 'br', 'section', 'article', 'details', 'small', 'figcaption', 'table', 'figure'}
SKIP = {'script', 'style', 'svg', 'template', 'button', 'select', 'form', 'nav'}


def slug(text):
    s = text.translate(SUBS).lower()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s[:48].strip('-') or 'section'


class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []

    def text(self, skip=SKIP):
        out = []
        for c in self.children:
            if isinstance(c, str):
                out.append(c)
            elif c.tag not in skip:
                t = c.text(skip)
                out.append(' ' + t + ' ' if c.tag in BLOCK else t)
        return ''.join(out)

    def iter(self):
        for c in self.children:
            if isinstance(c, Node):
                yield c
                yield from c.iter()


class Tree(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node('root', [], None)
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.children.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.children.append(data)


def clean(t):
    return re.sub(r'\s+', ' ', t).strip()


def container_of(h):
    """The panel/article/section that holds this heading's content."""
    n = h.parent
    while n is not None and n.tag not in ('article', 'section', 'details') and 'panel' not in n.attrs.get('class', ''):
        n = n.parent
    return n or h.parent


def build():
    entries = []
    for folder, num, name in UNITS:
        path = os.path.join(ROOT, folder, 'index.html')
        tree = Tree()
        with open(path, encoding='utf-8') as f:
            tree.feed(f.read())
        main = next((n for n in tree.root.iter() if n.tag == 'main'), None)
        if main is None:
            continue
        used = {}
        for el in main.iter():
            if el.attrs.get('id'):
                used[el.attrs['id']] = 1
        section_title = ''
        for h in [n for n in main.iter() if n.tag in ('h2', 'h3')]:
            title = clean(h.text(skip={'script', 'style', 'svg', 'template'}))
            if not title:
                continue
            if h.tag == 'h2':
                section_title = title
            hid = h.attrs.get('id')
            if not hid and h.tag == 'h3':
                base = 't-' + slug(title)
                hid, k = base, 2
                while hid in used:
                    hid = base + '-' + str(k)
                    k += 1
                used[hid] = 1
            if not hid:
                # an h2 without an id: link to its section
                sec = h.parent
                while sec is not None and not sec.attrs.get('id'):
                    sec = sec.parent
                hid = sec.attrs.get('id') if sec is not None else ''
            box = container_of(h)
            body = clean(box.text()) if box is not None else ''
            if body.startswith(title):
                body = body[len(title):].strip()
            # vocabulary words from flip cards inside this box add searchable terms
            terms = [clean(s.text()) for s in (box.iter() if box is not None else []) if s.tag == 'summary']
            entries.append({
                'u': num,
                'un': name,
                'href': folder + '/' + ('#' + hid if hid else ''),
                't': title,
                's': section_title if h.tag == 'h3' else '',
                'b': body[:500],
                'k': ' · '.join(t for t in terms if t)[:300],
            })
    return entries


def main():
    entries = build()
    out = os.path.join(ROOT, 'assets', 'search-index.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('/* Generated by tools/build-search-index.py — do not edit by hand. */\n')
        f.write('window.SG_INDEX = ')
        json.dump(entries, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('%d entries -> %s (%d KB)' % (len(entries), out, os.path.getsize(out) // 1024))


if __name__ == '__main__':
    main()
