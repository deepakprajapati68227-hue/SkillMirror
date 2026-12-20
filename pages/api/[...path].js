// Preserve the original request stream for JSON, audio uploads and cookies.
export { default } from "../../backend/server.mjs";

export const config = {
  api: { bodyParser: false, externalResolver: true },
  maxDuration: 60,
};
