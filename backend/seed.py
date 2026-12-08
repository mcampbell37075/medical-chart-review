CODES = {
    "E11.9": "Type 2 diabetes mellitus without complications",
    "E11.65": "Type 2 diabetes mellitus with hyperglycemia",
    "I10": "Essential (primary) hypertension",
    "I50.9": "Heart failure, unspecified",
    "J45.20": "Mild intermittent asthma, uncomplicated",
    "J45.909": "Unspecified asthma, uncomplicated",
    "J44.9": "Chronic obstructive pulmonary disease, unspecified",
    "M54.50": "Low back pain, unspecified",
    "N18.3": "Chronic kidney disease, stage 3 (unspecified stage)",
    "N18.30": "Chronic kidney disease, stage 3 unspecified",
}

CASES = [
    ("Maya Thompson", 58, "Feb 24, 2026", "Primary care", "Dr. Elena Ruiz", "pending",
     "Diabetes follow-up",
     "Patient returns for routine follow-up of type 2 diabetes and hypertension. Home glucose readings are within goal on the current regimen. No hyperglycemia is documented. A prior outside problem list mentions stage 3 chronic kidney disease, but the clinician states this diagnosis is unsupported in the available records.",
     ["I10"], ["E11.65", "N18.3"]),
    ("James Okafor", 46, "Feb 23, 2026", "Pulmonology", "Dr. Priya Shah", "in_review",
     "Asthma follow-up",
     "The clinician documents mild intermittent asthma without acute exacerbation. No evidence of COPD is noted. Continue rescue inhaler as needed.",
     [], ["J45.909", "J44.9"]),
    ("Sofia Chen", 64, "Feb 21, 2026", "Primary care", "Dr. Elena Ruiz", "pending",
     "Blood pressure check",
     "Essential hypertension is documented. Blood pressure is at goal on the current regimen. Continue home monitoring.",
     [], ["I10"]),
    ("Noah Williams", 52, "Feb 20, 2026", "Internal medicine", "Dr. Aaron Brooks", "pending",
     "Diabetes medication review",
     "The clinician documents type 2 diabetes with hyperglycemia after a review of elevated home glucose readings. Medication adjustment and follow-up were discussed.",
     [], ["E11.9"]),
    ("Isabel Rivera", 70, "Feb 19, 2026", "Cardiology", "Dr. Aaron Brooks", "in_review",
     "Cardiology follow-up",
     "Essential hypertension is documented. The clinician reviewed a historical heart failure entry and states there is insufficient evidence to support it for this encounter.",
     ["I10"], ["I50.9"]),
    ("Oliver Patel", 39, "Feb 18, 2026", "Primary care", "Dr. Elena Ruiz", "approved",
     "Back pain visit",
     "Patient reports low back pain following gardening. The clinician documents uncomplicated low back pain.",
     [], ["M54.50"]),
]


def seed_charts():
    charts = []
    for index, case in enumerate(CASES, start=1042):
        name, age, date, service, clinician, status, reason, note, regular, suspects = case
        charts.append({
            "id": f"CH-{index}", "patient": name, "age": age, "date": date,
            "service": service, "clinician": clinician, "status": status,
            "reason": reason, "note": note, "reviewer": "Alex Morgan",
            "codes": [
                {"code": code, "label": CODES[code], "suspect": suspect,
                 "decision": "confirm" if status == "approved" else None,
                 "replacement": None}
                for suspect, codes in [(True, suspects), (False, regular)] for code in codes
            ],
        })
    return charts
