const algoFile = pw => `# -*- coding: utf-8 -*-
"""
ملف الألجوريذم والباسورد لتطبيق "مقالات"
========================================
الملف ده فيه كل اللي يلزم لقراءة القصة أو بناء التطبيق من جديد.
تحذير: الباسورد مكتوب هنا صريح. ما تحفظوش في نفس مكان المقالات المشفرة.

التشغيل:
    pip install cryptography
    python algorithm.py maqalat.zip            يفك كل الفصول في فولدر chapters (نص txt، ونسخة منسقة html)

الخطوات من القصة للمقال (الصيغة MQL1):
 1. الفصل يتكتب JSON بترميز UTF-8:  {"id": رقم مميز, "t": عنوان الفصل, "b": النص الصافي, "h": النص المنسق HTML, "d": القاموس، "m": البيانات، "cr"/"up": وقت الإنشاء والتعديل}
    في h:  data-s = المتكلم في الحوار (me = أنا)، data-k = فقرة برمز (أنواعها في d.sym)، data-t = المسار (d.tracks) أو العالم (d.worlds)، data-w = كلمة من القاموس، data-x = كلمة مستثناة
    في d:  types = الأنواع وشكلها، words = الكلمات ونوعها ولونها، f = حقول البيانات.
    لو فيه "k": "a" يبقى ده مقال عادي بتنسيقه، مش فصل. و"a" و"ad" تنسيق المقال الظاهر وقاموسه. العلامات واسم المتكلم بيترسموا منه وقت العرض
 2. يتضغط بـ zlib.
 3. المفتاح = PBKDF2-HMAC-SHA256(الباسورد UTF-8 بعد توحيد NFC, salt 16 بايت, 600000 لفة) = 32 بايت
 4. التشفير AES-256-GCM بـ nonce عشوائي 12 بايت، من غير بيانات إضافية، والـ tag في آخر الناتج.
 5. الحزمة = "MQL1" + salt (16) + nonce (12) + الناتج المشفر
 6. كل بايت يتحول 8 بت (الأكبر الأول):  0 = U+200B   و   1 = U+2060
 7. الحروف غير المرئية تتوزع بالتساوي بعد المسافات في نص المقال.
الفك هو نفس الخطوات بالعكس: اجمع الحرفين دول بس من الملف بترتيبهم وتجاهل كل حاجة تانية.
ملف المقال: أول سطر عنوان المقال، سطر فاضي، وبعده النص. وترتيب الفصول من رقم اسم الملف.
"""
import html, json, os, re, sys, unicodedata, zipfile, zlib
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

PASSWORD = ${JSON.stringify(pw)}
ZERO, ONE = "\\u200b", "\\u2060"
_keys = {}

def key_for(password, salt):
    if (password, salt) not in _keys:
        pw = unicodedata.normalize("NFC", password).encode("utf-8")
        _keys[password, salt] = PBKDF2HMAC(hashes.SHA256(), 32, salt, 600000).derive(pw)
    return _keys[password, salt]

def encode(chapter, cover, password=PASSWORD, salt=None):
    """chapter = {"id","t","b"}  ->  نص المقال وجواه الفصل"""
    salt, nonce = salt or os.urandom(16), os.urandom(12)
    data = zlib.compress(json.dumps(chapter, ensure_ascii=False).encode("utf-8"))
    pack = b"MQL1" + salt + nonce + AESGCM(key_for(password, salt)).encrypt(nonce, data, None)
    hidden = "".join(ONE if b == "1" else ZERO for x in pack for b in format(x, "08b"))
    words = cover.split(" ")
    gaps = len(words) - 1
    if not gaps:
        return cover + hidden
    out = words[0]
    for i in range(gaps):
        out += " " + hidden[len(hidden)*i//gaps : len(hidden)*(i+1)//gaps] + words[i+1]
    return out

def decode(text, password=PASSWORD):
    """نص المقال -> الفصل، أو None لو مقال عادي"""
    bits = "".join("1" if c == ONE else "0" for c in text if c in (ZERO, ONE))
    pack = bytes(int(bits[i:i+8], 2) for i in range(0, len(bits) // 8 * 8, 8))
    if pack[:4] != b"MQL1":
        return None
    data = AESGCM(key_for(password, pack[4:20])).decrypt(pack[20:32], pack[32:], None)
    return json.loads(zlib.decompress(data).decode("utf-8"))

COLORS = dict(c2="#a10300", c5="#ac4f00", c9="#776b00", c10="#504e00", c3="#077006", c11="#003d02", c6="#00615a", c12="#0071a0", c1="#0055de", c13="#131a66", c4="#4d1d7f", c14="#9c00aa", c7="#b11a6b", c15="#750031", c16="#4e1d00", c8="#696a6b", c17="#333d41")

def title(ch):
    """رقم الفصل من ترتيبه في الملف، وبعده العنوان"""
    t = re.sub(r"^(ال)?فصل\\s*\\d+\\s*$", "", ch["t"])
    t = re.sub(r"^\\d+\\s*[.\\-:)]\\s+", "", t)
    return ("%d. %s" % (ch["n"], t)).strip() if ch.get("n") else t

def to_html(ch):
    """صفحة منسقة من الفصل والقاموس"""
    d = ch.get("d") or {"types": [], "words": [], "me": {"col": "c6"}}
    types, css = {t["id"]: t for t in d["types"]}, []
    q = lambda s: json.dumps(s, ensure_ascii=False)
    for w in d["words"] + [{"id": "me", "w": "أنا", "ty": "", "col": d["me"]["col"]}]:
        t = types.get(w["ty"], {})
        col = COLORS.get(w.get("col") or t.get("col"), "inherit")
        if not w.get("del"):
            s = '[data-w="%s"]' % w["id"]
            css.append("%s{color:%s;%s%s%s}" % (s, col, "font-weight:700;" if t.get("b") else "", "font-style:italic;" if t.get("i") else "", "text-decoration:underline" if t.get("u") else ""))
            if t.get("m"):
                css.append("%s::before{content:%s}%s::after{content:%s}" % (s, q(t["m"][0]), s, q(t["m"][1])))
        s = 'p[data-s="%s"]' % w["id"]
        css.append("%s{border-right:3px solid %s;padding-right:12px}%s::before{content:%s;color:%s;font-weight:700;margin-left:.4em}%s+%s::before{content:none}" % (s, "#888" if col == "inherit" else col, s, q(w["w"] + ":"), col, s, s))
    for t in d.get("sym", []):
        s = 'p[data-k="%s"]' % t["id"]
        c, l = COLORS.get(t.get("col"), "inherit"), COLORS.get(t.get("lc") or t.get("col"), "#666666")
        css.append("%s{color:%s;%s%s%s%s%s%s%s}" % (s, c, "font-weight:700;" if t.get("b") else "", "font-style:italic;" if t.get("i") else "", "text-decoration:underline;" if t.get("u") else "",
            "font-size:%s;" % {"2": ".82em", "5": "1.3em", "6": "1.65em"}[t["z"]] if t.get("z") else "", "text-align:%s;" % t["al"] if t.get("al") else "",
            "border-right:3px solid %s;padding-right:12px;" % l if t.get("ln") else "", "background:%s22;padding:.45em 14px;width:fit-content;" % l if t.get("bg") else ""))
        if t.get("mg"):
            css.append("%s{margin-left:%dpx;margin-right:%dpx}" % (s, t["mg"] * 14, t["mg"] * 14))
        if t.get("pre"):
            css.append("%s::before{content:%s;font-weight:700;margin-left:.4em}%s+%s::before{content:none}" % (s, q(t["pre"]), s, s))
    tracks = {t["id"]: t for t in d.get("tracks", [])}
    runs = [(t["id"], t["n"], t["lc"], t["bc"]) for t in tracks.values()] + [(w["id"], tracks[w["tr"]]["n"] + ": " + w["n"], w.get("col") or tracks[w["tr"]]["lc"], w.get("col") or tracks[w["tr"]]["bc"]) for w in d.get("worlds", []) if w["tr"] in tracks]
    for i, n, l, b in runs:
        s = 'section[data-t="%s"]' % i
        css.append("%s{border-right:5px solid %s;background:%s1f;padding:.6em 1em .1em;margin:1.2em 0}%s::before{content:%s;font-weight:700;color:%s}" % (s, COLORS[l], COLORS[b], s, q(n), COLORS[l]))
    # كل فقرات ورا بعض في نفس المسار بتتجمع في إطار واحد
    body, known, cur = "", {x[0] for x in runs}, ""
    for part in re.findall(r"<(p|ul|ol)\\b([^>]*)>(.*?)</\\1>(?=<(?:p|ul|ol)\\b|$)", ch["h"], re.S):
        m = re.search(r'data-t="([^"]+)"', part[1])
        k = m.group(1) if m and m.group(1) in known else ""
        if k != cur:
            body += ("</section>" if cur else "") + ('<section data-t="%s">' % k if k else "")
            cur = k
        body += "<%s%s>%s</%s>" % (part[0], re.sub(r' data-t="[^"]+"', "", part[1]), part[2], part[0])
    body += "</section>" if cur else ""
    names, meta = {"ev": "تاريخ الأحداث", **{f["id"]: f["n"] for f in d.get("f", [])}}, ch.get("m") or {}
    info = "".join("<li><b>%s:</b> %s</li>" % (html.escape(names[k]), html.escape("، ".join(v) if isinstance(v, list) else str(v))) for k, v in meta.items() if k in names)
    base = ":root{--rd:19px}body{max-width:42em;margin:2em auto;padding:0 1em;font:19px/1.8 Amiri,serif}p{margin:0 0 .9em;white-space:pre-wrap}.th{color:#666;font-style:italic}font[size='2']{font-size:.82em}font[size='5']{font-size:1.3em}font[size='6']{font-size:1.65em}"
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>%s</title><style>%s</style><h1>%s</h1>%s</html>' % (html.escape(title(ch)), base + "".join(css), html.escape(title(ch)), ("<ul>%s</ul>" % info if info else "") + body)

if __name__ == "__main__":
    os.makedirs("chapters", exist_ok=True)
    with zipfile.ZipFile(sys.argv[1]) as z:
        n = 0
        for name in sorted(z.namelist()):
            ch = decode(z.read(name).decode("utf-8"))
            if ch and ch.get("k") == "a":
                os.makedirs("articles", exist_ok=True)
                with open("articles/%s.html" % re.sub(r'[\\\\/:*?"<>|\\n]', " ", ch["t"])[:80], "w", encoding="utf-8") as f:
                    f.write(to_html({**ch, "m": (ch.get("a") or {}).get("m")}))
            elif ch:
                n += 1
                ch["n"] = n
                safe = re.sub(r'[\\\\/:*?"<>|\\n]', " ", ch["t"])[:80]
                with open("chapters/%s.txt" % ("%03d - %s" % (n, safe)).rstrip(" -"), "w", encoding="utf-8", newline="") as f:
                    f.write(title(ch) + "\\n\\n" + ch["b"])
                if ch.get("h"):
                    with open("chapters/%s.html" % ("%03d - %s" % (n, safe)).rstrip(" -"), "w", encoding="utf-8") as f:
                        f.write(to_html(ch))
        print("chapters:", n)
`;
