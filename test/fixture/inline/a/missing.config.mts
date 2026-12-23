import base from "../base.mts";

export default {
  a: 1,
  extends: [base, { extends: "./sibling.json" }],
};
