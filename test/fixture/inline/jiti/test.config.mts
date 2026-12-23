import * as base from "../base.mts";

// Not supported by native type stripping, forces the jiti fallback
enum Value {
  One = 1,
}

export default {
  jiti: Value.One,
  extends: [base, import("../b/layer.mts")],
};
