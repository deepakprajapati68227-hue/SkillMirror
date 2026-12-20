export default {
  devIndicators: false,
  ...(process.env.VERCEL === "1" ? {} : { output: "export" }),
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
};
