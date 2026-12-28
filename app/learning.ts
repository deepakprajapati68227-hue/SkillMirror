export type Attempt = {
  role: string;
  lesson: string;
  date: string;
  correct: number;
  self: boolean;
  missed: string[];
};
export type Fit = {
  title: string;
  company: string;
  location: string;
  deadline: string;
  formal: string[];
  required: string[];
  preferred: string[];
  assessment: { skill: string; status: string; reason: string }[];
  eligibility: string;
  resumeFormal?: { status: string; reason: string }[];
  interview: string[];
};
export type Job = {
  id: string;
  source: string;
  fit: Fit;
  status: string;
  plan?: string;
  due?: string;
};
export type Learning = {
  recent?: string[];
  favourites?: string[];
  discoverySize?: number;
  interviewsDone?: number;
  personalised?: boolean;
  attempts?: Attempt[];
  responses?: { question: string; answer: string }[];
  adaptive?: Record<
    number,
    { question: string; choices: string[]; interests?: number[] }
  >;
  matches?: {
    role: string;
    estimate: number;
    why: string;
    gap: string;
    next: string;
  }[];
  jobs?: Job[];
  focus?: Record<string, string>;
};
export async function learn(
  task: string,
  context: unknown,
  url?: string,
  document?: File,
) {
  let file;
  if (document) {
    if (
      document.size > 2100000 ||
      !["image/jpeg", "image/png", "application/pdf"].includes(document.type)
    )
      throw Error("file");
    const data = await new Promise<string>((resolve, reject) => {
      const f = new FileReader();
      f.onload = () => resolve(String(f.result).split(",")[1]);
      f.onerror = reject;
      f.readAsDataURL(document);
    });
    file = { mimeType: document.type, data };
  }
  const response = await fetch(
    (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/learn",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task,
        context: JSON.stringify(context),
        url,
        file,
      }),
    },
  );
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
