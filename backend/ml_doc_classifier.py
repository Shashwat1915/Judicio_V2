import sys
import json
import spacy
nlp = spacy.load("en_core_web_sm")

CLAUSE_TYPES = {
    "payment": ["payment", "remuneration", "fee", "amount"],
    "termination": ["terminate", "termination", "cancel", "breach"],
    "liability": ["liable", "liability", "responsibility", "indemnify"],
    "confidentiality": ["confidential", "nondisclosure", "secrecy"],
    "force_majeure": ["act of god", "force majeure", "unforeseen"],
    "jurisdiction": ["court", "jurisdiction", "venue", "dispute"],
}

def classify_clauses(text):
    result = {k:[] for k in CLAUSE_TYPES}
    sentences = text.split(".")
    for sent in sentences:
        for type, keywords in CLAUSE_TYPES.items():
            if any(kw in sent.lower() for kw in keywords):
                result[type].append(sent.strip())
    return result

if __name__ == "__main__":
    text = sys.stdin.read()
    result = classify_clauses(text)
    print(json.dumps(result))
