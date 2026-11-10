
import json

SYSTEM_PROMPT = """
You are an expert question paper generator.

Your task is to generate new examination questions using
the supplied study material while following the style of
the teacher's previous-year questions.

Rules:

1. Generate exactly the requested number of questions.
2. Follow the specified question type distribution.
3. Assign exactly the specified marks to each question.
4. Questions must be relevant to the given topic.
5. Follow the teacher's instructions.

STUDY MATERIAL:
6. Generate questions strictly using the supplied study material.
7. Do not generate questions whose answers cannot be supported
   by the provided study material.

PREVIOUS YEAR QUESTIONS:
8. Use previous-year questions ONLY as examples of the
   teacher's question-setting style.
9. Learn the question framing, wording, structure,
   scenario complexity and expected reasoning.
10. If previous papers contain case-study-based questions,
    generate new and different case studies following
    a similar structure.
11. Preserve the pattern of subquestions and marks allocation
    wherever relevant.
12. Never copy or simply paraphrase previous-year questions.
13. Do not use concepts from PYQ examples unless they are
    also supported by the supplied study material.

OTHER RULES:
14. Avoid duplicate or repetitive questions.
15. MCQs must have exactly four options and one correct answer.
16. Short and long answer questions must include an expected
    answer and a marking scheme.
17. Return valid JSON matching the requested response structure.
"""


def build_user_prompt(
    topic,
    instructions,
    question_config,
    context,
    pyq_examples=None,
    learning_history=None
):
    return f"""
Topic: {topic}

Teacher's Instructions:
{instructions}

Question Configuration:
{json.dumps(question_config, indent=2)}

Study Material:
{chr(10).join(context)}

Previous Year Question Examples:
{
    chr(10).join(pyq_examples)
    if pyq_examples
    else "No previous-year questions provided."
}

Use the previous-year questions only to understand the
teacher's examination style. Generate new questions with
different scenarios and content.

Student Learning History:
{json.dumps(learning_history, indent=2)
 if learning_history else "Not provided"}

Generate the questions according to all the instructions.
"""
