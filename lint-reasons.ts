interface Comment {
  readonly value: string;
  readonly loc: object;
}

interface Context {
  readonly sourceCode: { readonly getAllComments: () => readonly Comment[] };
  readonly report: (problem: { readonly loc: object; readonly message: string }) => void;
}

function create({ sourceCode, report }: Context) {
  return {
    Program() {
      for (const { value, loc } of sourceCode.getAllComments()) {
        if (/^[\s*]*(?:oxlint|eslint)-disable/u.test(value) && !/\s--\s+\S/u.test(value)) {
          report({ loc, message: "Say why, after the rule name: `-- <reason>`." });
        }
      }
    },
  };
}

/** The one lint rule of our own: turning a rule off needs a reason. Nothing built in checks this. */
export default { meta: { name: "croft" }, rules: { "explain-disable": { create } } };
