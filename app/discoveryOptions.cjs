// Shared by generation and display so legacy saved questions are checked too.
function validOptions(item) {
  if (!Array.isArray(item?.choices)) return false;
  const options = item.choices.map((s) =>
    typeof s === "string"
      ? s
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, " ")
          .trim()
      : "",
  );
  const scores = item.interests;
  if (
    scores
      ? !Array.isArray(scores) ||
        scores.length !== options.length ||
        scores.some((n) => !Number.isInteger(n) || n < 0 || n > 5)
      : options.length !== 6
  )
    return false;
  const generic =
    /^(analysis|patterns and evidence|data analysis|building systems|creative design|visual design|helping people|strategy|planning and strategy|physical devices|hardware|design|other|all of the above|none of the above)$/;
  return (
    options.length >= 4 &&
    options.length <= 6 &&
    new Set(options).size === options.length &&
    options.every((s) => s.split(" ").length >= 3 && !generic.test(s))
  );
}
module.exports = { validOptions };
