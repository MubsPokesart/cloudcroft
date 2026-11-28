import { money } from "../../../../../packages/core/src/money.ts";
import { label } from "../../shared/format.ts";
import { lines } from "./lines.ts";

export const total = label(money(lines.length));
