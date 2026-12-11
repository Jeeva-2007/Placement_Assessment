"""Read a grading request from stdin and emit the demo grade as JSON."""

import json
import sys


def main():
    request = json.load(sys.stdin)
    for field in ("answer", "question", "referenceAnswer", "rubric"):
        if not isinstance(request.get(field), str) or not request[field].strip():
            raise ValueError(f"Missing or invalid grading field: {field}")
    max_score = request.get("maxScore", 10)
    if not isinstance(max_score, int) or not 1 <= max_score <= 100:
        raise ValueError("maxScore must be between 1 and 100.")

    json.dump({
        "score": round(max_score * 0.7),
        "maxScore": max_score,
        "feedback": "Sample feedback: Good explanation of the main idea. Add a concrete example and explain the trade-off to make the answer stronger.",
    }, sys.stdout)


if __name__ == "__main__":
    main()
