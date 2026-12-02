import re
from app.services.nlp.heuristics import classify, sentiment, severity, keywords, summarize
try:
 import spacy
 try: nlp=spacy.load("en_core_web_sm")
 except OSError: nlp=spacy.blank("en")
except Exception: nlp=None

def entities(text):
 out=[]
 if nlp:
  doc=nlp(text)
  out=[{"text":e.text,"type":e.label_,"start":e.start_char,"end":e.end_char} for e in getattr(doc,"ents",[])]
 if not out:
  patterns=[(r"\b(?:New Delhi|Delhi|Mumbai|Bengaluru|Hyderabad|Chennai|Pune|London|New York)\b","LOCATION"),
           (r"\b(?:vendor|supplier|third-party)\b","ORGANIZATION"),
           (r"\b(?:fraud|breach|phishing|ransomware|suspicious transaction|control gap)\b","RISK_SIGNAL"),
           (r"\b(?:GDPR|ISO 27001|SOC 2|DPDP)\b","FRAMEWORK")]
  for pattern,label in patterns:
   for m in re.finditer(pattern,text,re.I):
    out.append({"text":m.group(),"type":label,"start":m.start(),"end":m.end()})
 seen=set(); unique=[]
 for e in out:
  key=(e["text"].lower(),e["type"])
  if key not in seen: seen.add(key); unique.append(e)
 return unique
def analyze(text):
 return {"entities":entities(text),"classification":classify(text),"sentiment":sentiment(text),
         "severity":severity(text),"summary":summarize(text),"keywords":keywords(text)}
