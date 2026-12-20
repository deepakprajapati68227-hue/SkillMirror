type Activity = { kind: string; title: string };

// Keep the curriculum objective intact for quiz generation and saved plans.
export function activityName({ kind, title }: Activity) {
  if (kind === "Learn") return title;
  const names: Record<string, string> = {
    Apply: "Try it on your own",
    Test: "Check your work",
    Explain: "Teach it to a classmate",
    Extend: "Change one thing",
    Review: "Try again from memory",
  };
  if (isEditorSetup(title)) {
    if (kind === "Apply") return "Create your first file";
    if (kind === "Test") return "Reopen your project";
  }
  if (/calculate the mean of three marks/i.test(title)) {
    if (kind === "Apply") return "Average your own marks";
    if (kind === "Test") return "What happens with a zero?";
  }
  if (/hello[ ,]+world/i.test(title)) {
    if (kind === "Apply") return "Print a two-line introduction";
    if (kind === "Test") return "Check your program’s output";
  }
  return names[kind] ?? title;
}

function isEditorSetup(title: string) {
  return (
    /\b(install|set up|configure)\b/i.test(title) &&
    /\b(code editor|text editor|vscode|vs code|visual studio code|ide)\b/i.test(
      title,
    )
  );
}

export function directions(title: string, step: number) {
  const stage = step % 6;
  const examples = [
    "Find a worked example in the guide or lesson. Follow it once and note the most important step.",
    "Put the example away. Make your own version and save it for comparison.",
    "Compare your work with the example. Identify one difference and decide whether it changes the result.",
    "Write three steps a classmate could follow. Explain why the order matters.",
    "Change one assumption. Predict what will change, then check your prediction.",
    "Repeat the exercise without your notes. Look back and correct anything you missed.",
  ];
  if (isEditorSetup(title)) {
    examples[0] =
      "Open your code editor. If you need one, install it from its official website. Find the command for opening a folder.";
    examples[1] =
      "Create a folder called Practice. Open it in your editor, type a greeting and save the file as hello.txt.";
    examples[2] =
      "Close the editor and open the Practice folder again. Check that hello.txt still contains your greeting.";
  } else if (/calculate the mean of three marks/i.test(title)) {
    examples[0] =
      "Use Python to average 68, 82 and 90. Check that your result is 80.";
    examples[1] =
      "Choose three new marks. Calculate their average by hand, then use Python to compare the two results.";
    examples[2] =
      "Try three identical marks, then include a zero. Check that all three marks still count in the average.";
  } else if (/hello[ ,]+world/i.test(title)) {
    examples[0] =
      "Find the output command in your language. Use it to display Hello World and run the program.";
    examples[1] =
      "Write a new program that prints your name and a hobby on separate lines.";
    examples[2] =
      "Change the greeting, save the file and run it again. Check the spaces, punctuation and line breaks.";
  } else if (
    /^(define|identify|describe|explain|understand|compare|recognise|recognize|distinguish)\b/i.test(
      title,
    )
  ) {
    examples[0] =
      "Read the explanation and write the main idea in one sentence. Leave out any terms you cannot explain yet.";
    examples[1] =
      "Give a real example from a course or project. Point out where the idea appears.";
    examples[2] =
      "Give a second example that looks similar but does not fit. Explain the deciding difference.";
  }
  return (step >= 6 ? "Use a fresh example this time. " : "") + examples[stage];
}
