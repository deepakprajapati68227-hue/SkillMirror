// A focused question bank for the built-in form lab.
const questions = [
  [
    "Which element gives a text input a visible caption that users can click?",
    "label",
    "title",
    "caption",
    "legend",
    "A label identifies its associated control and increases the clickable area.",
  ],
  [
    'Which label matches <input id="city">?',
    '<label for="city">City</label>',
    '<label for="town">City</label>',
    '<label id="city">City</label>',
    "<span>City</span>",
    "The label’s for value must match the input id.",
  ],
  [
    "Which attribute on a label points to a control by id?",
    "for",
    "name",
    "ref",
    "value",
    "Use for on the label and id on the input.",
  ],
  [
    "Which example associates a visible label without a for attribute?",
    "<label>City <input></label>",
    "<label>City</label><input>",
    "<input><span>City</span>",
    "<p>City</p><input>",
    "Nesting the input inside the label creates an implicit association.",
  ],
  [
    "Why keep a visible label when a field has a placeholder?",
    "The hint disappears as you type",
    "A placeholder blocks input",
    "Labels validate email addresses",
    "A placeholder is never read aloud",
    "A persistent label helps people check the meaning of a filled field.",
  ],
  [
    "Where does the native required attribute go for a text field?",
    "On the input",
    "On the label",
    "On the form",
    "On the legend",
    "Use required on the input and include a visible indication for users.",
  ],
  [
    "Which element captions a fieldset of related controls?",
    "legend",
    "summary",
    "header",
    "title",
    "Place the legend first inside a fieldset to describe the group.",
  ],
  [
    "Which attribute must be unique for each input in the same document?",
    "id",
    "class",
    "placeholder",
    "type",
    "Duplicate IDs can link a label to the wrong field.",
  ],
  [
    "How can you quickly test a text input’s label with a mouse?",
    "Click the label and check focus",
    "Refresh the page",
    "Submit a blank form",
    "Resize the window",
    "Clicking its associated label should focus the text input.",
  ],
  [
    'The label uses for="email". Its input has name="email" and id="contact". What fixes the link?',
    'Set for="contact"',
    'Set name="contact"',
    'Set type="email"',
    'Set class="email"',
    "The association uses the id, not the name, type or CSS class.",
  ],
];
export function labelQuiz(context) {
  let lessons;
  try {
    lessons = JSON.parse(context).lessons;
  } catch {
    return null;
  }
  if (
    !Array.isArray(lessons) ||
    !lessons.length ||
    !lessons.every(
      (t) =>
        Array.isArray(t) &&
        /^(label application fields|build a form with visible labels)$/i.test(
          t[1],
        ),
    )
  )
    return null;
  return {
    items: questions.map(([question, right, a, b, c, why], i) => {
      const choices = [a, b, c],
        answer = [2, 0, 3, 1, 0, 2, 1, 3, 2, 1][i];
      choices.splice(answer, 0, right);
      return { question, choices, answer, why };
    }),
  };
}
