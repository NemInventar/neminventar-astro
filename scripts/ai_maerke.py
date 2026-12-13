"""Mærk et AI-billede i filen selv: IPTC DigitalSourceType = trainedAlgorithmicMedia som XMP (Joachim 13-12-2026 "5 ja").

Google Merchant Center kræver mærket på AI-genererede produktbilleder fra 31-01-2027, og det er samme mærke, Google
Billeder læser. Rumbillederne til "Eksempler fra designeren" er AI (scripts/designer_eksempler_rum.py kalder maerk()
for hvert billede, det sætter ind). Ingen nye værktøjer: XMP-pakken lægges som APP1-segment efter JFIF-hovedet.

  python scripts/ai_maerke.py <fil eller mappe> [...]          mærk JPEG-filerne (springer over, hvor mærket findes)
  python scripts/ai_maerke.py --tjek <fil eller mappe> [...]   vis, hvilke der mangler mærket
"""
import sys
from pathlib import Path

KILDE = "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"
XMP_NS = b"http://ns.adobe.com/xap/1.0/\x00"
PAKKE = ('<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>'
         '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
         '<rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" '
         f'Iptc4xmpExt:DigitalSourceType="{KILDE}"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>').encode("utf-8")


def har_maerke(b: bytes) -> bool:
    return b"DigitalSourceType" in b and b"trainedAlgorithmicMedia" in b


def maerk(fil) -> str:
    """Læg mærket ind i en JPEG. Returnerer 'mærket', 'havde det' eller en fejl. Har filen allerede en XMP-pakke, røres den ikke."""
    p = Path(fil)
    b = p.read_bytes()
    if b[:2] != b"\xff\xd8":
        return "ikke JPEG"
    if har_maerke(b):
        return "havde det"
    if XMP_NS in b:
        return "har anden XMP, ikke rørt"
    i = 2
    if b[2:4] == b"\xff\xe0":                       # efter JFIF-hovedet (APP0), som JPEG-standarden vil have det
        i = 4 + int.from_bytes(b[4:6], "big")
    data = XMP_NS + PAKKE
    seg = b"\xff\xe1" + (len(data) + 2).to_bytes(2, "big") + data
    p.write_bytes(b[:i] + seg + b[i:])
    return "mærket"


def filer(args):
    for a in args:
        q = Path(a)
        yield from (sorted(q.glob("*.jpg")) if q.is_dir() else [q])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    tjek = "--tjek" in sys.argv
    args = [a for a in sys.argv[1:] if a != "--tjek"]
    if not args:
        sys.exit(__doc__)
    n = mangler = 0
    for f in filer(args):
        n += 1
        if tjek:
            if not har_maerke(f.read_bytes()):
                mangler += 1
                print(f"mangler  {f}")
        else:
            print(f"{maerk(f):24} {f}")
    if tjek:
        print(f"{mangler} af {n} mangler mærket")
