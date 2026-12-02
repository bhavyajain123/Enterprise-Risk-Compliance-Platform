import re
from collections import Counter
TAXONOMY = {
 "Fraud":["fraud","suspicious transaction","bribery","misconduct","money laundering"],
 "Cybersecurity":["breach","ransomware","malware","phishing","unauthorized access"],
 "Data Privacy":["personal data","privacy","data residency","consent","gdpr"],
 "Third-party":["vendor","supplier","third-party","outsourcing","subcontractor"],
 "Compliance":["non-compliance","regulatory","policy violation","audit finding","control gap"],
 "Operational":["outage","downtime","safety incident","business continuity","failure"],
}
def classify(text):
 low=text.lower(); scores={k:sum(low.count(t) for t in v) for k,v in TAXONOMY.items()}
 best=max(scores,key=scores.get); return best if scores[best] else "General Risk"
def sentiment(text):
 words=set(re.findall(r"\b[a-z-]+\b",text.lower()))
 pos={"resolved","compliant","approved","effective","completed","secure"}
 neg={"suspicious","breach","failed","overdue","violation","critical","exposed","unauthorized"}
 n=len(words&neg)-len(words&pos)
 return "Negative" if n>0 else "Positive" if n<0 else "Neutral"
def severity(text):
 low=text.lower()
 if any(x in low for x in ["critical","breach","ransomware","fraud","immediate","material"]): return "Critical"
 if any(x in low for x in ["high","suspicious","overdue","violation","unauthorized"]): return "High"
 if any(x in low for x in ["medium","moderate","gap","incident"]): return "Medium"
 return "Low"
def keywords(text, limit=10):
 words=re.findall(r"\b[a-zA-Z][a-zA-Z0-9_-]{3,}\b",text.lower())
 stop={"this","that","with","from","have","were","been","their","there","which","into","about","should"}
 return [w for w,_ in Counter(w for w in words if w not in stop).most_common(limit)]
def summarize(text, n=3):
 return " ".join(re.split(r"(?<=[.!?])\s+",text.strip())[:n])[:1200]
